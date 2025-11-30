import json
import os
from sentence_transformers import SentenceTransformer
import numpy as np

INTENTS_PATH = "data/intents.json"
RAG_INDEX_PATH = "data/rag_index.json"

# موديل متعدد اللغات (عربي + إنجليزي)
MODEL_NAME = "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"


def load_intents():
    with open(INTENTS_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def build_rag_index():
    intents = load_intents()

    model = SentenceTransformer(MODEL_NAME)

    entries = []

    for intent in intents.get("intents", []):
        tag = intent.get("tag")
        patterns = intent.get("patterns", [])
        responses = intent.get("responses", [])

        for p in patterns:
            text = p.strip()
            if not text:
                continue

            emb = model.encode(text)
            entries.append({
                "text": text,
                "tag": tag,
                "responses": responses,
                "embedding": emb.tolist(),
            })

    if not entries:
        print("❌ No entries built for RAG.")
        return

    os.makedirs(os.path.dirname(RAG_INDEX_PATH), exist_ok=True)

    with open(RAG_INDEX_PATH, "w", encoding="utf-8") as f:
        json.dump(entries, f, ensure_ascii=False)

    print(f"✅ Saved RAG index with {len(entries)} entries to {RAG_INDEX_PATH}")


if __name__ == "__main__":
    build_rag_index()
