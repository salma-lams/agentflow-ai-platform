"""
LangGraph Multi-Agent Orchestrator
-----------------------------------
Supervisor pattern:
  Supervisor → decides which agent runs next
  Each agent has its own tools + prompt
  State flows through the graph until task is complete
"""
import os
from typing import TypedDict, Annotated, Sequence, Literal
import operator
from langchain_openai import ChatOpenAI
from langchain_core.messages import BaseMessage, HumanMessage, AIMessage, SystemMessage
from langchain_core.prompts import ChatPromptTemplate, MessagesPlaceholder
from langgraph.graph import StateGraph, END
from langgraph.prebuilt import create_react_agent

from tools.agent_tools import get_tools_for_agent


# ── State definition ─────────────────────────────────────────────
class AgentState(TypedDict):
    messages: Annotated[Sequence[BaseMessage], operator.add]
    next_agent: str
    steps: list          # execution log
    final_output: str
    iteration: int


# ── Agent definitions ─────────────────────────────────────────────
AGENT_CONFIGS = {
    "researcher": {
        "system": "You are a research specialist. Search for information, gather facts, and provide comprehensive findings. Be thorough and cite your sources.",
        "tools": ["web_search"],
    },
    "coder": {
        "system": "You are an expert software engineer. Write clean, efficient code. Always test your code with code_executor before returning results.",
        "tools": ["code_executor"],
    },
    "reviewer": {
        "system": "You are a critical reviewer. Evaluate the quality, accuracy, and completeness of work done by other agents. Point out issues and suggest improvements.",
        "tools": [],
    },
    "summarizer": {
        "system": "You are a concise summarizer. Take complex information and distill it into clear, actionable summaries. Focus on key insights.",
        "tools": [],
    },
    "planner": {
        "system": "You are a strategic planner. Break down complex problems into clear steps. Create actionable plans that other agents can execute.",
        "tools": [],
    },
    "critic": {
        "system": "You are a quality critic. Evaluate outputs for correctness, clarity, and usefulness. Provide a score (1-10) and specific feedback.",
        "tools": [],
    },
}


def build_graph(config: dict) -> StateGraph:
    """Build a LangGraph multi-agent graph from pipeline config."""

    selected_agents = config.get("agents", ["researcher", "summarizer"])
    max_steps = config.get("max_steps", 8)
    model_name = config.get("model", "gpt-4o-mini")

    llm = ChatOpenAI(model=model_name, temperature=0.1, api_key=os.getenv("OPENAI_API_KEY"))

    # ── Build individual agent nodes ──────────────────────────────
    agent_nodes = {}
    for agent_id in selected_agents:
        if agent_id not in AGENT_CONFIGS:
            continue
        agent_cfg = AGENT_CONFIGS[agent_id]
        tools = get_tools_for_agent(agent_cfg["tools"])

        if tools:
            agent_runnable = create_react_agent(llm, tools, state_modifier=agent_cfg["system"])
        else:
            # Pure LLM agent, no tools
            prompt = ChatPromptTemplate.from_messages([
                SystemMessage(content=agent_cfg["system"]),
                MessagesPlaceholder(variable_name="messages"),
            ])
            agent_runnable = prompt | llm

        agent_nodes[agent_id] = agent_runnable

    # ── Supervisor: decides next agent ────────────────────────────
    agent_list = list(agent_nodes.keys())
    options = agent_list + ["FINISH"]

    supervisor_prompt = f"""You are a supervisor managing these specialized agents: {', '.join(agent_list)}.

Given the conversation and task, decide which agent should act next, or FINISH if the task is complete.

Rules:
- Start with planner if available, else researcher
- Use reviewer or critic before finishing if available
- FINISH when the task has a complete, high-quality answer
- Avoid repeating the same agent consecutively unless necessary
- Maximum {max_steps} total agent calls

Respond with ONLY one word: the agent name or FINISH."""

    def supervisor_node(state: AgentState) -> AgentState:
        if state["iteration"] >= max_steps:
            return {**state, "next_agent": "FINISH"}

        messages = state["messages"]
        response = llm.invoke([
            SystemMessage(content=supervisor_prompt),
            *messages,
            HumanMessage(content=f"Iteration {state['iteration']}/{max_steps}. Which agent should act next? Options: {', '.join(options)}")
        ])

        decision = response.content.strip()
        # Validate decision
        if decision not in options:
            # Try to extract valid agent name
            for opt in options:
                if opt.lower() in decision.lower():
                    decision = opt
                    break
            else:
                decision = "FINISH"

        return {**state, "next_agent": decision}

    # ── Agent executor node factory ────────────────────────────────
    def make_agent_node(agent_id: str, agent_runnable):
        def agent_node(state: AgentState) -> AgentState:
            # Get last user message as task
            last_human = next(
                (m for m in reversed(state["messages"]) if isinstance(m, HumanMessage)),
                HumanMessage(content="Complete the task.")
            )

            try:
                if hasattr(agent_runnable, 'invoke'):
                    result = agent_runnable.invoke({"messages": state["messages"]})
                    if isinstance(result, dict):
                        output = result.get("messages", [])[-1].content if result.get("messages") else str(result)
                    else:
                        output = result.content if hasattr(result, 'content') else str(result)
                else:
                    output = str(agent_runnable)
            except Exception as e:
                output = f"Agent {agent_id} error: {str(e)}"

            step = {
                "agent": agent_id,
                "action": f"{AGENT_CONFIGS.get(agent_id, {}).get('system', '')[:60]}...",
                "result": output[:500],
                "iteration": state["iteration"],
            }

            return {
                **state,
                "messages": [AIMessage(content=f"[{agent_id.upper()}]: {output}")],
                "steps": state["steps"] + [step],
                "iteration": state["iteration"] + 1,
            }
        return agent_node

    # ── Build graph ────────────────────────────────────────────────
    graph = StateGraph(AgentState)

    # Add supervisor node
    graph.add_node("supervisor", supervisor_node)

    # Add agent nodes
    for agent_id, agent_runnable in agent_nodes.items():
        graph.add_node(agent_id, make_agent_node(agent_id, agent_runnable))
        graph.add_edge(agent_id, "supervisor")  # always return to supervisor

    # Supervisor routing
    def route_supervisor(state: AgentState) -> str:
        next_a = state.get("next_agent", "FINISH")
        if next_a == "FINISH" or next_a not in agent_nodes:
            return END
        return next_a

    graph.add_conditional_edges("supervisor", route_supervisor)
    graph.set_entry_point("supervisor")

    return graph.compile()


async def run_pipeline(input_text: str, config: dict) -> dict:
    """Run the multi-agent pipeline and return results."""
    graph = build_graph(config)

    initial_state = AgentState(
        messages=[HumanMessage(content=input_text)],
        next_agent="",
        steps=[],
        final_output="",
        iteration=0,
    )

    result = await graph.ainvoke(initial_state)

    # Extract final output from last AI message
    ai_messages = [m for m in result["messages"] if isinstance(m, AIMessage)]
    final_output = ai_messages[-1].content if ai_messages else "No output generated."

    return {
        "output": final_output,
        "steps": result.get("steps", []),
        "total_iterations": result.get("iteration", 0),
    }
