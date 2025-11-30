import json
import os
import subprocess
import re

INTENTS_PATH = "data/intents.json"
SOURCE_PATH = "data/knowledge_en.txt"  # ملف الألغاز/الأسئلة الإنجليزي


def load_intents():
    with open(INTENTS_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def save_intents(intents):
    with open(INTENTS_PATH, "w", encoding="utf-8") as f:
        json.dump(intents, f, ensure_ascii=False, indent=2)


def parse_english_qa_file(path):
    """
    يقرأ ملف إنجليزي بصيغة مثل:

    1. Question text...?

    Answer line 1
    Answer line 2 (اختياري)

    2. Next question...?
    Next answer...

    ويرجع قائمة:
    [
      ("What are two things you can never eat for breakfast?", "Lunch and Dinner"),
      ("What is always coming but never arrives?", "Tomorrow"),
      ...
    ]
    """
    if not os.path.exists(path):
        print(f"❌ File {path} does not exist.")
        return []

    with open(path, "r", encoding="utf-8") as f:
        lines = [line.rstrip("\n") for line in f.readlines()]

    qa_pairs = []
    current_q = None
    current_a_lines = []

    question_pattern = re.compile(r"^\s*\d+\.\s*(.+)")

    for line in lines:
        stripped = line.strip()

        # نتجاهل الأسطر الفارغة
        if stripped == "":
            continue

        # نتجاهل الأسطر اللي تبدأ بـ Related:
        if stripped.startswith("Related:"):
            continue

        # هل هو سطر سؤال؟ (مثلاً: "1. What ...")
        q_match = question_pattern.match(stripped)
        if q_match:
            # لو فيه سؤال/جواب سابقين نضيفهم أول
            if current_q and current_a_lines:
                answer_text = " ".join(l.strip() for l in current_a_lines if l.strip())
                if answer_text:
                    qa_pairs.append((current_q, answer_text))

            # نبدأ سؤال جديد
            current_q = q_match.group(1).strip()
            current_a_lines = []
        else:
            # هذا سطر من الإجابة
            if current_q is not None:
                current_a_lines.append(stripped)

    # آخر سؤال/جواب لو ما تسكّر في اللوب
    if current_q and current_a_lines:
        answer_text = " ".join(l.strip() for l in current_a_lines if l.strip())
        if answer_text:
            qa_pairs.append((current_q, answer_text))

    return qa_pairs


def add_qa_to_intents(qa_pairs, intents):
    """
    يحوّل كل سؤال/جواب إلى intent جديد
    tag يكون en_kb_N
    """
    if "intents" not in intents:
        intents["intents"] = []

    count_before = len(intents["intents"])

    for i, (q, a) in enumerate(qa_pairs, start=1):
        new_tag = f"en_kb_{count_before + i}"
        new_intent = {
            "tag": new_tag,
            "patterns": [q],
            "responses": [a],
        }
        intents["intents"].append(new_intent)

    return intents


def main():
    print("📄 Reading English Q/A file...")
    qa_pairs = parse_english_qa_file(SOURCE_PATH)
    if not qa_pairs:
        print("❌ No Q/A pairs found in file.")
        return

    print(f"✅ Found {len(qa_pairs)} Q/A pairs.")

    print("📦 Loading existing data/intents.json...")
    intents = load_intents()

    print("➕ Adding Q/A pairs to intents...")
    intents = add_qa_to_intents(qa_pairs, intents)

    print("💾 Saving updated data/intents.json...")
    save_intents(intents)

    print("🧠 Running train.py to retrain the model...")
    result = subprocess.run(["python", "train.py"])

    if result.returncode == 0:
        print("✅ Training finished successfully and data.pth updated.")
    else:
        print("❌ Training failed, please check train.py.")


if __name__ == "__main__":
    main()
