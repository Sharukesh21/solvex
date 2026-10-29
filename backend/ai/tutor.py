import os
from typing import TypedDict, Annotated, List
from langchain_openai import ChatOpenAI
from langchain_core.messages import HumanMessage, SystemMessage, AnyMessage
from langgraph.graph import StateGraph, START, END
from langgraph.graph.message import add_messages
from qdrant_client import QdrantClient

# Environment Configuration
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "sk-placeholder")
QDRANT_URL = os.getenv("QDRANT_URL", "http://localhost:6333")

llm = ChatOpenAI(model="gpt-4o", api_key=OPENAI_API_KEY, temperature=0.2)
qdrant = QdrantClient(url=QDRANT_URL)

class MentorState(TypedDict):
    messages: Annotated[List[AnyMessage], add_messages]
    context: str

def retrieve_context(state: MentorState) -> MentorState:
    """Retrieves related study notes from Vector DB (RAG) based on the latest query."""
    latest_msg = state["messages"][-1].content
    try:
        # Placeholder for actual Qdrant embedding search
        # results = qdrant.search(collection_name="study_notes", query_vector=embed(latest_msg), limit=3)
        # context = "\n".join([res.payload["text"] for res in results])
        context = "Relevant context from student's recent revision notes: Focus on kinematics equations."
    except Exception:
        context = ""
    return {"messages": state["messages"], "context": context}

def mentor_node(state: MentorState) -> MentorState:
    """Invokes the LLM with the system prompt and retrieved context."""
    system_prompt = f"""
    You are an expert, encouraging study mentor for a high school / university student.
    Your goal is to guide them using the Socratic method rather than just giving answers.
    
    Relevant Context from their notes:
    {state.get('context', 'None')}
    """
    
    messages = [SystemMessage(content=system_prompt)] + state["messages"]
    response = llm.invoke(messages)
    
    return {"messages": [response], "context": state["context"]}

# Build LangGraph Workflow
workflow = StateGraph(MentorState)
workflow.add_node("retrieve", retrieve_context)
workflow.add_node("mentor", mentor_node)

workflow.add_edge(START, "retrieve")
workflow.add_edge("retrieve", "mentor")
workflow.add_edge("mentor", END)

app_graph = workflow.compile()

def ask_mentor(message: str, history: List[dict] = None) -> str:
    """Main entry point for API to call the LangGraph AI."""
    inputs = {"messages": [HumanMessage(content=message)]}
    result = app_graph.invoke(inputs)
    return result["messages"][-1].content
