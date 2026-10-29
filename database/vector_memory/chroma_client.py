import chromadb

def get_chroma_client():
    client = chromadb.PersistentClient(path="./chroma_db")
    return client

def get_memory_collection(client):
    return client.get_or_create_collection(name="memory")
