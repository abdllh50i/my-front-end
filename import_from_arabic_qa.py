import json
import os
import subprocess
import re

INTENTS_PATH = "data/intents.json"
SOURCE_PATH = "data/knowledge.txt"  # هنا ملف الأسئلة/الأجوبة العربي


def load_intents():
    with open(INTENTS_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def save_intents(intents):
    with open(INTENTS_PATH, "w", encoding="utf-8") as f:
        json.dump(intents, f, ensure_ascii=False, indent=2)


def parse_arabic_qa_file(path):
    """
    يقرأ ملف نصي عربي بصيغة مشابهة للي أرسلته:
    - سطر فيه سؤال (ينتهي بـ '؟')
    - بعده سطر فيه 'الإجابة: ...'

    ويرجع قائمة بالشكل:
    [
      ("ما هو الرقم الذي لا يوجد له رقم روماني خاص به؟", "صفر."),
      ("ما هو العدد الأولي الزوجي الوحيد؟", "الرقم 2."),
      ...
    ]
    """
    if not os.path.exists(path):
        print(f"❌ الملف {path} غير موجود.")
        return []

    with open(path, "r", encoding="utf-8") as f:
        lines = [line.strip() for line in f.readlines()]

    qa_pairs = []
    current_q = None

    for i, line in enumerate(lines):
        # نتجاهل العناوين مثل: "أسئلة جغرافيا سهلة..." الخ
        if not line:
            continue

        # نعتبر أي سطر فيه علامة استفهام عربية سؤال
        if "؟" in line and not line.startswith("الإجابة"):
            current_q = line.strip()

            # ندور على سطر الإجابة بعده
            for j in range(i + 1, len(lines)):
                ans_line = lines[j].strip()
                if not ans_line:
                    continue
                if ans_line.startswith("الإجابة"):
                    # نطلع النص بعد "الإجابة:"
                    answer = ans_line.split(":", 1)[-1].strip()
                    if not answer:
                        # لو كان السطر اللي بعده هو الجواب بدون "الإجابة:"
                        if j + 1 < len(lines):
                            answer = lines[j + 1].strip()
                    if current_q and answer:
                        qa_pairs.append((current_q, answer))
                    break

    return qa_pairs


def add_qa_to_intents(qa_pairs, intents):
    """
    يحوّل كل سؤال/جواب إلى intent جديد
    tag يكون kb_N
    """
    count_before = len(intents.get("intents", []))
    if "intents" not in intents:
        intents["intents"] = []

    for i, (q, a) in enumerate(qa_pairs, start=1):
        new_tag = f"kb_{count_before + i}"
        new_intent = {
            "tag": new_tag,
            "patterns": [q],
            "responses": [a],
        }
        intents["intents"].append(new_intent)

    return intents


def main():
    print("📄 قراءة الأسئلة والأجوبة من الملف العربي...")
    qa_pairs = parse_arabic_qa_file(SOURCE_PATH)
    if not qa_pairs:
        print("❌ لم يتم العثور على أي سؤال/إجابة بطريقة صحيحة.")
        return

    print(f"✅ تم استخراج {len(qa_pairs)} سؤال/جواب من الملف.")

    print("📦 تحميل data/intents.json الحالي...")
    intents = load_intents()

    print("➕ إضافة الأسئلة والأجوبة إلى intents...")
    intents = add_qa_to_intents(qa_pairs, intents)

    print("💾 حفظ data/intents.json بعد التحديث...")
    save_intents(intents)

    print("🧠 تشغيل train.py لإعادة تدريب النموذج على البيانات الجديدة...")
    result = subprocess.run(["python", "train.py"])

    if result.returncode == 0:
        print("✅ تم التدريب بنجاح وتحديث data.pth")
    else:
        print("❌ حدث خطأ أثناء التدريب، تأكد من train.py")


if __name__ == "__main__":
    main()
