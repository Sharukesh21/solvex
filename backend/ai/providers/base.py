"""Unified LLM Provider interface for EV 2.0."""
from abc import ABC, abstractmethod
from typing import AsyncIterator, Dict, List, Any, Optional


class LLMProvider(ABC):
    @abstractmethod
    async def generate(self, messages: List[Dict[str, Any]], config: Optional[Dict[str, Any]] = None) -> str:
        raise NotImplementedError

    @abstractmethod
    async def stream(self, messages: List[Dict[str, Any]], config: Optional[Dict[str, Any]] = None) -> AsyncIterator[str]:
        raise NotImplementedError

    @abstractmethod
    async def generate_with_tools(
        self,
        messages: List[Dict[str, Any]],
        tools: List[Dict[str, Any]],
        config: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        raise NotImplementedError
