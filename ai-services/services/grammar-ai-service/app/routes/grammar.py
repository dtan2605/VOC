from __future__ import annotations

import asyncio
import json
import random
import re
import uuid
from typing import Any, Literal

from fastapi import APIRouter, Body
from pydantic import BaseModel, Field

from app.services.llm_service import llm_service
from app.utils.helpers import clean, normalize_json_payload

router = APIRouter()

BATCH_CACHE: dict[str, dict] = {}

TENSES = [
    {"id": "present-simple", "name": "Present Simple", "desc": "Thói quen, sự thật hiển nhiên", "group": "basic"},
    {"id": "present-continuous", "name": "Present Continuous", "desc": "Đang xảy ra tại thời điểm nói", "group": "basic"},
    {"id": "present-perfect", "name": "Present Perfect", "desc": "Kinh nghiệm, hành động vừa xảy ra", "group": "basic"},
    {"id": "present-perfect-continuous", "name": "Present Perfect Continuous", "desc": "Hành động kéo dài đến hiện tại", "group": "basic"},
    {"id": "past-simple", "name": "Past Simple", "desc": "Hành động đã kết thúc trong quá khứ", "group": "past"},
    {"id": "past-continuous", "name": "Past Continuous", "desc": "Đang xảy ra tại thời điểm trong quá khứ", "group": "past"},
    {"id": "past-perfect", "name": "Past Perfect", "desc": "Xảy ra trước một hành động khác trong quá khứ", "group": "past"},
    {"id": "past-perfect-continuous", "name": "Past Perfect Continuous", "desc": "Kéo dài trước một thời điểm trong quá khứ", "group": "past"},
    {"id": "future-simple", "name": "Future Simple (will)", "desc": "Quyết định tức thời, dự đoán", "group": "future"},
    {"id": "going-to", "name": "Going to (be going to)", "desc": "Kế hoạch từ trước, dự đoán có bằng chứng", "group": "future"},
    {"id": "future-continuous", "name": "Future Continuous", "desc": "Sẽ đang xảy ra tại thời điểm trong tương lai", "group": "future"},
    {"id": "future-perfect", "name": "Future Perfect", "desc": "Sẽ hoàn thành trước thời điểm trong tương lai", "group": "future"},
    {"id": "future-perfect-continuous", "name": "Future Perfect Continuous", "desc": "Sẽ kéo dài đến thời điểm trong tương lai", "group": "future"},
]

QUESTION_TYPES = ["affirmative", "negative", "interrogative"]

TRICKY_PAIRS = [
    {"id": "present-perfect-vs-past-simple", "name": "Present Perfect vs Past Simple", "desc": "Phân biệt kinh nghiệm và thời điểm cụ thể"},
    {"id": "present-simple-vs-continuous", "name": "Present Simple vs Continuous", "desc": "Thói quen vs đang xảy ra"},
    {"id": "will-vs-going-to", "name": "Will vs Going to", "desc": "Quyết định tức thời vs kế hoạch"},
    {"id": "past-simple-vs-continuous", "name": "Past Simple vs Continuous", "desc": "Hành động ngắn vs hành động nền"},
    {"id": "present-perfect-vs-present-perfect-continuous", "name": "Present Perfect vs P.P. Continuous", "desc": "Kết quả vs quá trình"},
    {"id": "past-perfect-vs-past-simple", "name": "Past Perfect vs Past Simple", "desc": "Thứ tự hành động trong quá khứ"},
]


class GenerateQuestionRequest(BaseModel):
    tense: str = ""
    difficulty: int = 1
    isTricky: bool = False
    questionType: str = ""
    previousQuestions: list[str] = Field(default_factory=list)


class GenerateBatchRequest(BaseModel):
    tense: str = ""
    count: int = 10
    difficulty: int = 1
    isTricky: bool = False
    questionType: str = ""


class GenerateBatchResponse(BaseModel):
    batchId: str
    questions: list[GenerateQuestionResponse]
    tense: str
    count: int


class GenerateQuestionResponse(BaseModel):
    question: str
    hint: str
    explanation: str
    acceptedAnswers: list[str]
    type: Literal["fill-blank", "sentence-correction"]
    tense: str
    difficulty: int


class GrammarCheckRequest(BaseModel):
    question: str
    tense: str = ""
    hint: str = ""
    explanation: str = ""
    acceptedAnswers: list[str] = Field(default_factory=list)
    userAnswer: str


class GrammarCheckResponse(BaseModel):
    isCorrect: bool
    matchedAnswer: str | None = None
    expectedAnswer: str
    normalizedUserAnswer: str
    feedback: str
    confidence: float = 0.0
    source: Literal["local", "llm"] = "local"


class TensesListResponse(BaseModel):
    tenses: list[dict[str, str]]
    trickyPairs: list[dict[str, str]]
    groups: list[dict[str, str | list[str]]]
    questionTypes: list[str]


def normalize_answer(value: str) -> str:
    normalized = clean(value).lower()
    normalized = normalized.replace("'", "'")
    normalized = re.sub(r"[^\w\s']", " ", normalized)
    normalized = normalized.replace("'", "")
    return re.sub(r"\s+", " ", normalized).strip()


def build_expected_answer(accepted_answers: list[str]) -> str:
    unique_answers: list[str] = []
    seen: set[str] = set()
    for answer in accepted_answers:
        normalized = clean(answer)
        key = normalize_answer(normalized)
        if not normalized or key in seen:
            continue
        seen.add(key)
        unique_answers.append(normalized)
    return " / ".join(unique_answers)


@router.get("/api/grammar/tenses", response_model=TensesListResponse)
async def list_tenses():
    tense_ids_by_group: dict[str, list[str]] = {}
    for t in TENSES:
        g = t.get("group", "basic")
        tense_ids_by_group.setdefault(g, []).append(t["id"])
    groups = [
        {"id": "basic", "label": "Thì cơ bản", "tenseIds": tense_ids_by_group.get("basic", [])},
        {"id": "past", "label": "Thì quá khứ", "tenseIds": tense_ids_by_group.get("past", [])},
        {"id": "future", "label": "Thì tương lai", "tenseIds": tense_ids_by_group.get("future", [])},
    ]
    return TensesListResponse(tenses=TENSES, trickyPairs=TRICKY_PAIRS, groups=groups, questionTypes=QUESTION_TYPES)


@router.post("/api/grammar/generate-question", response_model=GenerateQuestionResponse)
async def generate_question(request: GenerateQuestionRequest):
    return await _generate_single_question(
        tense=request.tense,
        difficulty=request.difficulty,
        is_tricky=request.isTricky,
        question_type=request.questionType,
        previous_questions=request.previousQuestions,
    )


FALLBACK_TEMPLATES: list[dict[str, Any]] = [
    {"tense": "present-simple", "question": "She ___ (work) in a hospital and helps patients every day.", "hint": "Hành động lặp đi lặp lại hằng ngày — dùng thì Present Simple.", "explanation": "Present Simple is used for routines and habits. 'She' is third person singular, so add -s.", "answers": ["works"], "type": "fill-blank"},
    {"tense": "present-simple", "question": "The sun ___ (rise) in the east every morning.", "hint": "Sự thật hiển nhiên, luôn đúng — dùng thì gì?", "explanation": "Present Simple expresses general truths. The sun rises in the east.", "answers": ["rises"], "type": "fill-blank"},
    {"tense": "present-simple", "question": "They ___ (not / like) coffee; they prefer tea.", "hint": "Câu phủ định với thói quen — dùng trợ động từ gì?", "explanation": "Present Simple negative: do/does + not + base verb. 'They' + don't + like.", "answers": ["don't like", "do not like"], "type": "fill-blank"},
    {"tense": "present-continuous", "question": "Right now, they ___ (play) football in the park.", "hint": "'Right now' chỉ hành động đang xảy ra — dùng thì gì?", "explanation": "Present Continuous is used for actions happening at the moment of speaking. They + are + V-ing.", "answers": ["are playing"], "type": "fill-blank"},
    {"tense": "present-continuous", "question": "Listen! Somebody ___ (sing) beautifully outside.", "hint": "'Listen!' — hành động đang xảy ra ngay lúc nói.", "explanation": "Present Continuous with 'Listen!' indicates an action in progress right now.", "answers": ["is singing"], "type": "fill-blank"},
    {"tense": "present-continuous", "question": "She ___ (study) for her exams this week, so she's very busy.", "hint": "Hành động đang diễn ra trong khoảng thời gian hiện tại (this week).", "explanation": "Present Continuous can describe an action happening around now, not necessarily at this moment.", "answers": ["is studying", "'s studying"], "type": "fill-blank"},
    {"tense": "present-perfect", "question": "She ___ (live) in this city since she was a child.", "hint": "'Since' + mốc thời gian — hành động từ quá khứ đến hiện tại.", "explanation": "Present Perfect with 'since' indicates an action that started in the past and continues to now.", "answers": ["has lived", "'s lived"], "type": "fill-blank"},
    {"tense": "present-perfect", "question": "I ___ (never / eat) sushi before. Is it good?", "hint": "Kinh nghiệm chưa từng có — 'never' + thì gì?", "explanation": "Present Perfect is used for life experiences. 'Never' goes between have/has and the past participle.", "answers": ["have never eaten", "'ve never eaten"], "type": "fill-blank"},
    {"tense": "present-perfect", "question": "They ___ (already / finish) their homework.", "hint": "'Already' — hành động vừa hoàn thành, không cần thời gian cụ thể.", "explanation": "'Already' with Present Perfect emphasizes completion before now.", "answers": ["have already finished", "'ve already finished"], "type": "fill-blank"},
    {"tense": "present-perfect-continuous", "question": "It ___ (rain) for three hours and it's still raining.", "hint": "Hành động kéo dài liên tục đến hiện tại — nhấn mạnh quá trình.", "explanation": "Present Perfect Continuous emphasizes the duration of an action that continues to now.", "answers": ["has been raining", "'s been raining"], "type": "fill-blank"},
    {"tense": "present-perfect-continuous", "question": "She looks tired because she ___ (work) all morning.", "hint": "Kết quả có thể thấy (mệt) từ hành động kéo dài.", "explanation": "Present Perfect Continuous explains a present result of a recent continuous action.", "answers": ["has been working", "'s been working"], "type": "fill-blank"},
    {"tense": "past-simple", "question": "They ___ (go) to Da Nang last summer for their vacation.", "hint": "'Last summer' — thời gian đã kết thúc, dùng thì quá khứ.", "explanation": "Past Simple: go → went. 'Last summer' is a finished time in the past.", "answers": ["went"], "type": "fill-blank"},
    {"tense": "past-simple", "question": "She ___ (buy) a new car yesterday.", "hint": "'Yesterday' — hành động đã xảy ra và kết thúc.", "explanation": "Past Simple for completed actions. Buy → bought (irregular).", "answers": ["bought"], "type": "fill-blank"},
    {"tense": "past-simple", "question": "We ___ (not / see) that movie last night.", "hint": "Câu phủ định quá khứ — dùng trợ động từ gì?", "explanation": "Past Simple negative: did + not + base verb.", "answers": ["didn't see", "did not see"], "type": "fill-blank"},
    {"tense": "past-continuous", "question": "While I ___ (study) for the exam, my roommate was watching TV.", "hint": "'While' + hành động nền đang diễn ra.", "explanation": "Past Continuous for a background action in progress. I + was + V-ing.", "answers": ["was studying"], "type": "fill-blank"},
    {"tense": "past-continuous", "question": "At 8 PM last night, they ___ (have) dinner together.", "hint": "Thời điểm cụ thể trong quá khứ — hành động đang xảy ra.", "explanation": "Past Continuous for an action in progress at a specific past time.", "answers": ["were having"], "type": "fill-blank"},
    {"tense": "past-perfect", "question": "By the time we arrived, the movie ___ (already / start).", "hint": "Hành động xảy ra trước một mốc trong quá khứ.", "explanation": "Past Perfect: had + past participle. The movie started before we arrived.", "answers": ["had already started", "'d already started"], "type": "fill-blank"},
    {"tense": "past-perfect", "question": "She ___ (never / see) such a beautiful sunset before that day.", "hint": "Kinh nghiệm trước một thời điểm trong quá khứ.", "explanation": "Past Perfect expresses an experience before a past moment. Never had + V3.", "answers": ["had never seen", "'d never seen"], "type": "fill-blank"},
    {"tense": "past-perfect-continuous", "question": "They ___ (wait) for two hours when the bus finally arrived.", "hint": "Hành động kéo dài cho đến một mốc trong quá khứ.", "explanation": "Past Perfect Continuous emphasizes duration before a past event.", "answers": ["had been waiting", "'d been waiting"], "type": "fill-blank"},
    {"tense": "future-simple", "question": "I think it ___ (rain) tomorrow. The sky is very dark.", "hint": "Dự đoán dựa vào suy nghĩ cá nhân — dùng 'will'.", "explanation": "'Will' for predictions based on opinion. 'I think' signals a prediction.", "answers": ["will rain", "'ll rain"], "type": "fill-blank"},
    {"tense": "future-simple", "question": "I ___ (help) you with your bags. They look heavy.", "hint": "Quyết định tức thời tại thời điểm nói — không có kế hoạch trước.", "explanation": "'Will' for spontaneous decisions made at the moment of speaking.", "answers": ["will help", "'ll help"], "type": "fill-blank"},
    {"tense": "going-to", "question": "They ___ (build) a new school in our neighborhood next year.", "hint": "Kế hoạch đã được quyết định từ trước — 'be going to'.", "explanation": "'Be going to' expresses a plan or intention decided before the moment of speaking.", "answers": ["are going to build"], "type": "fill-blank"},
    {"tense": "going-to", "question": "Look at those dark clouds! It ___ (rain) soon.", "hint": "Dự đoán có bằng chứng trực quan — dùng 'going to'.", "explanation": "'Be going to' for predictions with present evidence (dark clouds).", "answers": ["is going to rain"], "type": "fill-blank"},
    {"tense": "future-continuous", "question": "This time next week, I ___ (lie) on a beach in Thailand.", "hint": "Thời điểm cụ thể trong tương lai — hành động đang diễn ra.", "explanation": "Future Continuous: will be + V-ing. Describes an action in progress at a specific future time.", "answers": ["will be lying", "'ll be lying"], "type": "fill-blank"},
    {"tense": "future-continuous", "question": "Don't call at 8 PM; we ___ (have) dinner then.", "hint": "Hành động sẽ đang xảy ra tại một thời điểm trong tương lai.", "explanation": "Future Continuous for an action that will be in progress at a stated future time.", "answers": ["will be having", "'ll be having"], "type": "fill-blank"},
    {"tense": "future-perfect", "question": "By next summer, I ___ (graduate) from university.", "hint": "Hành động sẽ hoàn thành trước một mốc tương lai.", "explanation": "Future Perfect: will have + V3. Expresses completion before a future time.", "answers": ["will have graduated", "'ll have graduated"], "type": "fill-blank"},
    {"tense": "future-perfect", "question": "She ___ (finish) the report by the time the meeting starts.", "hint": "Hoàn thành trước một hành động khác trong tương lai.", "explanation": "Future Perfect: will have + V3. The report will be finished before the meeting.", "answers": ["will have finished", "'ll have finished"], "type": "fill-blank"},
    {"tense": "future-perfect-continuous", "question": "By December, I ___ (work) here for five years.", "hint": "Hành động kéo dài đến một thời điểm trong tương lai.", "explanation": "Future Perfect Continuous: will have been + V-ing. Emphasizes duration before a future time.", "answers": ["will have been working", "'ll have been working"], "type": "fill-blank"},
]


def _fallback_question(tense_name: str, difficulty: int) -> GenerateQuestionResponse:
    tense_id = next((t["id"] for t in TENSES if t["name"].lower().replace(" ", "-") == tense_name.lower().replace(" ", "-") or t["id"] == tense_name), None)
    matching = [t for t in FALLBACK_TEMPLATES if t["tense"] == (tense_id or tense_name)]
    if not matching:
        matching = FALLBACK_TEMPLATES[:3]
    template = random.choice(matching)
    return GenerateQuestionResponse(
        question=template["question"],
        hint=template["hint"],
        explanation=template["explanation"],
        acceptedAnswers=list(template["answers"]),
        type=template["type"],
        tense=tense_name,
        difficulty=difficulty,
    )


def _is_valid_question(q: str, qtype: str, accepted: list[str], tense: str) -> bool:
    if not q or len(q) < 10:
        return False
    if not accepted or all(not a.strip() for a in accepted):
        return False
    if qtype == "sentence-correction":
        return False
    if "___" not in q:
        return False
    return True


def _parse_batch_response(raw: dict | str | None) -> list[dict]:
    if raw is None:
        return []
    if isinstance(raw, dict):
        for key in ("questions", "items", "data", "results"):
            val = raw.get(key)
            if isinstance(val, list):
                return [v for v in val if isinstance(v, dict)]
        return [raw]
    text = raw.strip()
    if text.startswith("```json"):
        text = text[7:]
    if text.startswith("```"):
        text = text[3:]
    if text.endswith("```"):
        text = text[:-3]
    text = text.strip()
    try:
        data = json.loads(text)
        if isinstance(data, list):
            return [v for v in data if isinstance(v, dict)]
        if isinstance(data, dict):
            return [data]
    except json.JSONDecodeError:
        pass
    match = re.search(r"\[.*\]", text, re.DOTALL)
    if match:
        try:
            data = json.loads(match.group())
            if isinstance(data, list):
                return [v for v in data if isinstance(v, dict)]
        except json.JSONDecodeError:
            pass
    return []


def _batch_prompt(
    tense: str, tense_name: str, count: int,
    difficulty: int, is_tricky: bool, question_type: str,
) -> dict[str, str]:
    system = (
        "You are an English grammar examiner. Generate unique English grammar questions. "
        "Return ONLY valid JSON. No markdown, no extra text.\n\n"
        'Wrap the array in a key "questions":\n'
        '{\n'
        '  "questions": [\n'
        '    {\n'
        '      "question": "fill-in-the-blank with ___ or sentence-correction",\n'
        '      "type": "fill-blank" or "sentence-correction",\n'
        '      "hint": "hint in Vietnamese, 1-2 sentences",\n'
        '      "explanation": "explanation in English, 2-3 sentences",\n'
        '      "acceptedAnswers": ["valid answer 1", "valid answer 2"]\n'
        '    }\n'
        "  ]\n"
        "}\n\n"
        "Rules:\n"
        "1. Questions MUST be in English only.\n"
        "2. Hints in Vietnamese. Explanations in English.\n"
        "3. Use exactly ___ (3 underscores) for the blank in fill-blank questions.\n"
        "4. Include contractions as separate accepted answers.\n"
        f"5. All {count} questions must be DIFFERENT — vary sentence structure and context.\n"
        "6. fill-blank questions MUST contain ___ exactly once where the verb should go.\n"
        "7. type MUST be 'fill-blank' for ALL questions. Do NOT use 'sentence-correction'.\n"
        "8. The ___ blank must replace ONLY the main verb of the sentence (or auxiliary+verb). Do NOT blank out nouns, adjectives, or adverbs.\n"
        "9. Each fill-blank question must test the VERB TENSE — not vocabulary, not adjectives.\n"
        "10. acceptedAnswers must have at least one non-empty string — the correct verb form(s).\n\n"
        "Example:\n"
        '{"question": "She ___ to school every day.", "type": "fill-blank", "hint": "Thói quen hằng ngày — dùng Present Simple.", "explanation": "Present Simple for habits. She + goes.", "acceptedAnswers": ["goes"]}'
    )

    diff_labels = {1: "basic understanding", 2: "intermediate", 3: "advanced/proficient"}
    qtype_map = {
        "affirmative": "All questions must require the affirmative (khẳng định) form.",
        "negative": "All questions must require the negative (phủ định) form.",
        "interrogative": "All questions must require the interrogative (câu hỏi) form.",
    }
    tricky_inst = (
        f"Create questions that could be confused with similar tenses. "
        f"Include subtle time markers where only '{tense_name}' is correct."
        if is_tricky or not tense.startswith("present-")
        else ""
    )

    user = (
        f"Generate {count} grammar questions for: {tense_name}\n"
        f"Difficulty: {difficulty} ({diff_labels.get(difficulty, 'intermediate')})\n"
        f"{qtype_map.get(question_type, 'Mix affirmative, negative, and interrogative forms.')}\n"
        f"{tricky_inst}"
    )
    return {"system": system, "user": user}


async def _generate_single_question(
    tense: str,
    difficulty: int,
    is_tricky: bool,
    question_type: str,
    previous_questions: list[str],
    tense_name: str | None = None,
) -> GenerateQuestionResponse:
    tense_info = next((t for t in TENSES if t["id"] == tense), None)
    tricky_info = next((t for t in TRICKY_PAIRS if t["id"] == tense), None)
    tense_name = tense_name or (tense_info["name"] if tense_info else (tricky_info["name"] if tricky_info else tense))
    is_tricky = is_tricky or tricky_info is not None

    difficulty_desc = {1: "basic understanding", 2: "intermediate", 3: "advanced/proficient"}

    system_prompt = (
        "You are an expert English grammar examiner. Generate a single grammar question "
        "that tests the user's understanding of English tenses. "
        "The question must NOT reveal the answer. "
        "Return valid JSON only with these exact keys:\n"
        "- question (string): a fill-in-the-blank (use ___) or sentence-correction question\n"
        "- type (string): 'fill-blank' or 'sentence-correction'\n"
        "- hint (string): a helpful hint in Vietnamese, 1-2 sentences\n"
        "- explanation (string): detailed explanation of the correct answer in English, 2-3 sentences\n"
        "- acceptedAnswers (array of strings): all valid answers (2-3 variants if applicable)\n\n"
        "Rules:\n"
        "1. For fill-blank, use ___ to indicate the blank. The question MUST be in English.\n"
        "2. For sentence-correction, provide an incorrect English sentence for the user to fix\n"
        "3. Include contractions as separate accepted answers (e.g., 'he is' and 'he's')\n"
        "4. Do NOT list multiple choice options — the user must type the answer\n"
        "5. Vary the questions — avoid repeating the same sentence structure\n"
        "6. question MUST be in English ONLY. hint in Vietnamese. explanation in English."
    )

    tricky_instruction = ""
    if is_tricky:
        tricky_instruction = (
            f"\n\nIMPORTANT: This is a TRICKY question about '{tense_name}'. "
            f"Create a question that could be confused with another similar tense. "
            f"The question should test whether the user truly understands when to use "
            f"'{tense_name}' versus a similar tense. Include subtle time markers or "
            f"context that makes only one tense correct."
        )

    qtype_label = question_type or "mixed"
    qtype_labels_map = {"affirmative": "khẳng định (affirmative)", "negative": "phủ định (negative)", "interrogative": "câu hỏi (interrogative)"}
    qtype_instruction = ""
    if qtype_label in qtype_labels_map:
        qtype_instruction = f"\nGenerate a {qtype_labels_map[qtype_label]} sentence. The question must require the user to produce the {qtype_labels_map[qtype_label]} form."
    fill_or_correct = 'fill-in-the-blank' if random.random() < 0.7 else 'sentence-correction'

    user_prompt = (
        f"Generate a grammar question for: '{tense_name}'\n"
        f"Difficulty level: {difficulty} ({difficulty_desc.get(difficulty, 'intermediate')})\n"
        f"Format: {fill_or_correct}\n"
        f"{f'Previous questions (avoid similar patterns): {json.dumps(previous_questions)}' if previous_questions else ''}"
        f"{tricky_instruction}"
        f"{qtype_instruction}"
    )

    result = await llm_service.call_with_timeout(
        system_prompt,
        user_prompt,
        timeout_seconds=30.0,
        temperature=0.7,
        context="grammar question generation",
    )

    parsed = normalize_json_payload(result)
    if not parsed:
        return _fallback_question(tense_name, difficulty)

    question = clean(parsed.get("question")) or ""
    if not question:
        return _fallback_question(tense_name, difficulty)

    qtype = parsed.get("type", "fill-blank")
    if qtype not in ("fill-blank", "sentence-correction"):
        qtype = "fill-blank"

    accepted = parsed.get("acceptedAnswers", [])
    if not isinstance(accepted, list):
        accepted = []
    cleaned_answers = [clean(a) for a in accepted if clean(a)]

    if not _is_valid_question(question, qtype, cleaned_answers, tense):
        return _fallback_question(tense_name, difficulty)

    return GenerateQuestionResponse(
        question=question,
        hint=clean(parsed.get("hint")) or "Hãy suy nghĩ về thì của động từ trong câu.",
        explanation=clean(parsed.get("explanation")) or "Xem lại công thức của thì này.",
        acceptedAnswers=cleaned_answers,
        type=qtype,
        tense=tense,
        difficulty=difficulty,
    )


@router.post("/api/grammar/generate-batch", response_model=GenerateBatchResponse)
async def generate_batch(request: GenerateBatchRequest):
    tense = request.tense or random.choice(TENSES)["id"]
    tense_info = next((t for t in TENSES if t["id"] == tense), None)
    tense_name = tense_info["name"] if tense_info else tense

    total_needed = request.count

    def _to_response(item: dict) -> GenerateQuestionResponse | None:
        q = clean(item.get("question")) or ""
        qtype = item.get("type", "fill-blank")
        if qtype not in ("fill-blank", "sentence-correction"):
            qtype = "fill-blank"
        accepted = item.get("acceptedAnswers", [])
        if not isinstance(accepted, list) or not accepted:
            accepted = []
        cleaned = [clean(a) for a in accepted if clean(a)]
        if not _is_valid_question(q, qtype, cleaned, tense):
            return None
        return GenerateQuestionResponse(
            question=q,
            hint=clean(item.get("hint")) or "Hãy suy nghĩ về thì của động từ trong câu.",
            explanation=clean(item.get("explanation")) or "Xem lại công thức của thì này.",
            acceptedAnswers=cleaned,
            type=qtype, tense=tense, difficulty=request.difficulty,
        )

    seen: set[str] = set()
    questions: list[GenerateQuestionResponse] = []

    for attempt in range(3):
        needed = total_needed - len(questions)
        if needed <= 0:
            break
        ask = min(15, needed + 5)
        prompt = _batch_prompt(
            tense=tense, tense_name=tense_name, count=ask,
            difficulty=request.difficulty, is_tricky=request.isTricky,
            question_type=request.questionType,
        )
        result = await llm_service.call_with_timeout(
            prompt["system"], prompt["user"],
            timeout_seconds=200.0, temperature=0.5,
            context="batch grammar generation",
        )
        for item in _parse_batch_response(result):
            resp = _to_response(item)
            if resp and resp.question not in seen:
                seen.add(resp.question)
                questions.append(resp)

    extra_idx = 0
    while len(questions) < total_needed:
        fb = _fallback_question(tense_name, request.difficulty)
        q = fb.question + str(extra_idx)
        questions.append(fb)
        extra_idx += 1

    questions = questions[:total_needed]

    batch_id = uuid.uuid4().hex[:12]
    BATCH_CACHE[batch_id] = {
        "questions": [q.model_dump() for q in questions],
        "tense": tense,
        "count": len(questions),
    }

    return GenerateBatchResponse(batchId=batch_id, questions=questions, tense=tense, count=len(questions))


def local_verdict(request: GrammarCheckRequest) -> GrammarCheckResponse:
    normalized_user_answer = normalize_answer(request.userAnswer)
    expected_answers = [clean(answer) for answer in request.acceptedAnswers if clean(answer)]
    expected = build_expected_answer(expected_answers)

    for answer in expected_answers:
        if normalize_answer(answer) == normalized_user_answer:
            return GrammarCheckResponse(
                isCorrect=True,
                matchedAnswer=answer,
                expectedAnswer=expected,
                normalizedUserAnswer=normalized_user_answer,
                feedback="Correct! The answer matches the target grammar pattern.",
                confidence=1.0,
                source="local",
            )

    return GrammarCheckResponse(
        isCorrect=False,
        matchedAnswer=None,
        expectedAnswer=expected,
        normalizedUserAnswer=normalized_user_answer,
        feedback="Not quite. Check the target structure and try again.",
        confidence=0.0,
        source="local",
    )


@router.post("/api/grammar/check", response_model=GrammarCheckResponse)
async def check_grammar(request: GrammarCheckRequest):
    local_result = local_verdict(request)
    if local_result.isCorrect or not request.acceptedAnswers:
        return local_result

    system_prompt = (
        "You are a friendly but precise English grammar tutor. "
        "Judge whether the user's answer is grammatically correct for the given question. "
        "Be generous with valid variations (contractions, alternative phrasings) "
        "but strict about tense correctness. "
        "If the answer is correct, explain WHY it works. "
        "If incorrect, explain WHAT the error is and HOW to fix it. "
        "Return JSON with exactly these keys: "
        "isCorrect (boolean), matchedAnswer (string or null), feedback (string), confidence (number from 0 to 1)."
    )

    user_prompt = (
        f"Tense: {request.tense or 'unknown'}\n"
        f"Question: {request.question}\n"
        f"Hint: {request.hint or '(none)'}\n"
        f"Explanation: {request.explanation or '(none)'}\n"
        f"Accepted answers: {', '.join(clean(a) for a in request.acceptedAnswers if clean(a))}\n"
        f"User's answer: {request.userAnswer}\n\n"
        "Assess the answer. Provide detailed, helpful feedback."
    )

    result = await llm_service.call_with_timeout(
        system_prompt,
        user_prompt,
        timeout_seconds=15.0,
        temperature=0.0,
        context="grammar checking",
    )

    parsed = normalize_json_payload(result)
    if not parsed:
        return local_result

    try:
        is_correct = bool(parsed.get("isCorrect"))
        confidence = float(parsed.get("confidence", 0.0))
    except (TypeError, ValueError):
        return local_result

    matched_answer = clean(parsed.get("matchedAnswer")) or None
    feedback = clean(parsed.get("feedback")) or local_result.feedback

    if not is_correct or confidence < 0.55:
        return GrammarCheckResponse(
            isCorrect=False,
            matchedAnswer=None,
            expectedAnswer=local_result.expectedAnswer,
            normalizedUserAnswer=local_result.normalizedUserAnswer,
            feedback=feedback or local_result.feedback,
            confidence=min(max(confidence, 0.0), 1.0),
            source="llm",
        )

    return GrammarCheckResponse(
        isCorrect=True,
        matchedAnswer=matched_answer,
        expectedAnswer=local_result.expectedAnswer,
        normalizedUserAnswer=local_result.normalizedUserAnswer,
        feedback=feedback or "Correct! Your answer is grammatically valid.",
        confidence=min(max(confidence, 0.0), 1.0),
        source="llm",
    )
