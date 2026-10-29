import logging
import os

class ChromaService:
    def __init__(self):
        self.client = None
        self.collection = None
        try:
            import chromadb
            # Use local persistent storage in the database folder
            db_path = os.path.join(os.path.dirname(__file__), 'chroma_data')
            self.client = chromadb.PersistentClient(path=db_path)
            self.collection = self.client.get_or_create_collection("ai_memory")
        except ImportError:
            logging.error("chromadb is not installed. Vector memory disabled.")
        except Exception as e:
            logging.error(f"Failed to initialize ChromaDB: {e}")

    def add_memory(self, memory_id, text, metadata=None):
        if self.collection:
            self.collection.upsert(
                documents=[text],
                metadatas=[metadata or {}],
                ids=[memory_id]
            )

    def search_memory(self, query, n_results=3):
        if self.collection:
            results = self.collection.query(
                query_texts=[query],
                n_results=n_results
            )
            return results
        return None

vector_memory = ChromaService()
