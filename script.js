const strategyTips = [
  {
    title: "Hunt for the hidden rule",
    text: "Before calculating, ask what pattern or relationship repeats."
  },
  {
    title: "Circle the key words",
    text: "Words like total, difference, next, or exactly can change the whole puzzle."
  },
  {
    title: "Test the choices",
    text: "Math Kangaroo is multiple choice, so sometimes trying answers is fastest."
  },
  {
    title: "Draw a tiny picture",
    text: "A sketch can turn a confusing word problem into something obvious."
  },
  {
    title: "Solve smaller pieces",
    text: "Break one hard problem into two or three easier questions."
  },
  {
    title: "Look for shortcuts",
    text: "Pairs, doubles, and friendly numbers save time and reduce mistakes."
  },
  {
    title: "Eliminate impossible answers",
    text: "Even without solving fully, you can often remove silly or too-large options."
  },
  {
    title: "Stay calm on strange puzzles",
    text: "If it looks unfamiliar, that is normal. Start with what you do understand."
  },
  {
    title: "Check if the answer makes sense",
    text: "A final quick check catches many slips before you move on."
  },
  {
    title: "Use tables for patterns",
    text: "Organized lists help when numbers change in a steady way."
  },
  {
    title: "Skip and return smartly",
    text: "Protect your confidence by taking quick wins before wrestling with a trap."
  },
  {
    title: "Explain it out loud",
    text: "Teaching the answer to someone else locks the idea into memory."
  }
];

const TOPIC_LABELS = {
  mixed: "Mixed Kangaroo Round",
  pattern: "Patterns",
  logic: "Logic",
  arithmetic: "Arithmetic",
  word: "Word Problems",
  geometry: "Geometry",
  counting: "Counting",
  divisibility: "Number Theory",
  measurement: "Time and Money",
  fractions: "Fractions"
};

const GRADE_LABELS = {
  early: "Grades 1-2",
  middle: "Grades 3-4",
  upper: "Grades 5-6"
};

const state = {
  score: 0,
  streak: 0,
  badges: 0,
  question: null
};

const strategyGrid = document.getElementById("strategyGrid");
const practiceForm = document.getElementById("practiceForm");
const answerGrid = document.getElementById("answerGrid");
const answerButtonTemplate = document.getElementById("answerButtonTemplate");
const questionText = document.getElementById("questionText");
const feedbackBox = document.getElementById("feedbackBox");
const nextQuestionButton = document.getElementById("nextQuestion");
const challengeMeta = document.getElementById("challengeMeta");
const scoreValue = document.getElementById("scoreValue");
const streakValue = document.getElementById("streakValue");
const badgeValue = document.getElementById("badgeValue");

function renderStrategies() {
  strategyGrid.innerHTML = "";

  strategyTips.forEach((tip, index) => {
    const card = document.createElement("article");
    card.className = "strategy-chip";
    card.style.animationDelay = `${index * 50}ms`;
    card.innerHTML = `<strong>${tip.title}</strong><p>${tip.text}</p>`;
    strategyGrid.appendChild(card);
  });
}

function gradeIndex(gradeBand) {
  return { early: 0, middle: 1, upper: 2 }[gradeBand];
}

function difficultyIndex(difficulty) {
  return { easy: 0, medium: 1, hard: 2 }[difficulty];
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function choice(array) {
  return array[randomInt(0, array.length - 1)];
}

function shuffle(array) {
  const items = [...array];

  for (let index = items.length - 1; index > 0; index -= 1) {
    const swapIndex = randomInt(0, index);
    [items[index], items[swapIndex]] = [items[swapIndex], items[index]];
  }

  return items;
}

function uniqueOptions(options) {
  const seen = new Set();
  return options.filter((option) => {
    const key = String(option);
    if (seen.has(key)) {
      return false;
    }

    seen.add(key);
    return true;
  });
}

function buildNumericOptions(answer, spread, extras = []) {
  const fallbackStep = Math.max(1, spread);
  const candidates = uniqueOptions([
    answer,
    ...extras,
    answer + fallbackStep,
    answer - fallbackStep,
    answer + fallbackStep + 1,
    answer - fallbackStep - 1,
    answer + fallbackStep * 2,
    answer - fallbackStep * 2
  ]).filter((option) => Number.isFinite(option) && option >= 0);

  return shuffle(candidates.slice(0, 4));
}

function buildChoiceOptions(answer, distractors) {
  return shuffle(uniqueOptions([answer, ...distractors]).slice(0, 4));
}

function labelDifficulty(difficulty) {
  return difficulty.charAt(0).toUpperCase() + difficulty.slice(1);
}

function labelTopic(topic) {
  return TOPIC_LABELS[topic];
}

function labelGradeBand(gradeBand) {
  return GRADE_LABELS[gradeBand];
}

function makePatternStepQuestion(gradeBand, difficulty) {
  const band = gradeIndex(gradeBand);
  const level = difficultyIndex(difficulty);
  const start = randomInt(2 + band * 5, 8 + band * 7);
  const step = randomInt(2 + level, 4 + band + level);
  const sequence = Array.from({ length: 5 }, (_, index) => start + step * index);
  const answer = sequence[sequence.length - 1] + step;

  return {
    prompt: `What number should come next in this pattern? ${sequence.join(", ")}, ...`,
    answer,
    options: buildNumericOptions(answer, step, [answer + step + 1, answer - 1]),
    explanation: `Each jump is ${step}, so the next number is ${sequence[4]} + ${step} = ${answer}.`,
    hint: "Check the difference between neighbors before you compute the next term.",
    flavor: "Growing sequence"
  };
}

function makeAlternatingPatternQuestion(gradeBand, difficulty) {
  const band = gradeIndex(gradeBand);
  const level = difficultyIndex(difficulty);
  const oddStart = randomInt(2 + band * 2, 5 + band * 3);
  const evenStart = oddStart + randomInt(2 + level, 4 + level + band);
  const oddStep = 1 + level;
  const evenStep = 2 + band;
  const sequence = [
    oddStart,
    evenStart,
    oddStart + oddStep,
    evenStart + evenStep,
    oddStart + oddStep * 2,
    evenStart + evenStep * 2
  ];
  const answer = oddStart + oddStep * 3;

  return {
    prompt: `This pattern uses two interlocking rules. What comes next? ${sequence.join(", ")}, ...`,
    answer,
    options: buildNumericOptions(answer, oddStep + evenStep, [sequence[5] + evenStep, answer + evenStep]),
    explanation: `The 1st, 3rd, 5th numbers grow by ${oddStep}. Those are ${sequence[0]}, ${sequence[2]}, ${sequence[4]}, so the next odd-position number is ${answer}.`,
    hint: "Split the pattern into odd-position numbers and even-position numbers.",
    flavor: "Alternating pattern"
  };
}

function makeArithmeticChainQuestion(gradeBand, difficulty) {
  const band = gradeIndex(gradeBand);
  const level = difficultyIndex(difficulty);
  const first = randomInt(18 + band * 20, 36 + band * 28);
  const second = randomInt(7 + level * 4, 14 + band * 5 + level * 6);
  const third = randomInt(5 + band * 3, 11 + band * 4 + level * 4);
  const answer = first + second - third;

  return {
    prompt: `Solve mentally: ${first} + ${second} - ${third} = ?`,
    answer,
    options: buildNumericOptions(answer, 4 + level, [first + second + third, first - second + third]),
    explanation: `First add ${first} and ${second} to get ${first + second}, then subtract ${third} to get ${answer}.`,
    hint: "Add or subtract in an order that keeps the numbers friendly.",
    flavor: "Mental arithmetic"
  };
}

function makeMissingNumberQuestion(gradeBand, difficulty) {
  const band = gradeIndex(gradeBand);
  const level = difficultyIndex(difficulty);
  const answer = randomInt(6 + band * 7, 16 + band * 11 + level * 3);
  const addOn = randomInt(8 + level * 3, 15 + band * 5 + level * 5);
  const total = answer + addOn;

  return {
    prompt: `What number belongs in the box? [ ] + ${addOn} = ${total}`,
    answer,
    options: buildNumericOptions(answer, 3 + band + level, [total - addOn - 1, addOn]),
    explanation: `The missing number plus ${addOn} makes ${total}, so subtract: ${total} - ${addOn} = ${answer}.`,
    hint: "Use the opposite operation to undo the addition.",
    flavor: "Equation puzzle"
  };
}

function makeLogicLineQuestion() {
  const groups = [
    ["Ava", "Ben", "Cora", "Drew"],
    ["Lina", "Milo", "Nia", "Owen"],
    ["Pia", "Ravi", "Sia", "Toby"]
  ];
  const names = choice(groups);
  const [first, second, third, fourth] = names;

  return {
    prompt: `${first}, ${second}, ${third}, and ${fourth} stand in a line. ${second} is between ${first} and ${third}. ${fourth} is after ${third}. Who is third in line?`,
    answer: third,
    options: buildChoiceOptions(third, [first, second, fourth]),
    explanation: `${second} being between ${first} and ${third} gives the order ${first}, ${second}, ${third}. Then ${fourth} must be last, so ${third} is third.`,
    hint: "Write the clues in order from left to right.",
    flavor: "Order and position"
  };
}

function makeLogicTableQuestion() {
  const groups = [
    ["Ari", "Bea", "Cam", "Dee"],
    ["Ivy", "Jude", "Kian", "Luz"],
    ["Mara", "Nico", "Opal", "Pax"]
  ];
  const names = choice(groups);
  const [first, second, third, fourth] = names;

  return {
    prompt: `${first}, ${second}, ${third}, and ${fourth} sit around a square table. ${first} sits opposite ${third}. ${second} sits next to ${first}. Who sits opposite ${second}?`,
    answer: fourth,
    options: buildChoiceOptions(fourth, [first, second, third]),
    explanation: `If ${first} and ${third} are opposite, then ${second} must sit beside ${first}. The only seat opposite ${second} belongs to ${fourth}.`,
    hint: "Imagine the four seats of a square and place the opposite pair first.",
    flavor: "Seating logic"
  };
}

function makeWordBoxesQuestion(gradeBand, difficulty) {
  const band = gradeIndex(gradeBand);
  const level = difficultyIndex(difficulty);
  const packs = randomInt(3 + band, 5 + band + level);
  const each = randomInt(4 + band, 6 + band + level);
  const extra = randomInt(2 + level, 6 + band + level);
  const answer = packs * each + extra;

  return {
    prompt: `Mina has ${packs} boxes with ${each} stickers in each box and ${extra} extra stickers. How many stickers does Mina have altogether?`,
    answer,
    options: buildNumericOptions(answer, each, [packs * (each + extra), answer - each]),
    explanation: `${packs} boxes of ${each} stickers make ${packs * each}. Add ${extra} extra stickers to get ${answer}.`,
    hint: "Find the total in the equal groups first, then add the extras.",
    flavor: "Multi-step total"
  };
}

function makeWordChangeQuestion(gradeBand, difficulty) {
  const band = gradeIndex(gradeBand);
  const level = difficultyIndex(difficulty);
  const start = randomInt(18 + band * 12, 32 + band * 14 + level * 5);
  const givenAway = randomInt(4 + level * 2, 9 + band * 3 + level * 3);
  const won = randomInt(3 + band, 8 + band * 3 + level * 2);
  const answer = start - givenAway + won;

  return {
    prompt: `Kai had ${start} game tokens. He gave away ${givenAway} tokens and later won ${won} more. How many tokens does he have now?`,
    answer,
    options: buildNumericOptions(answer, 4 + level, [start + givenAway + won, start - givenAway - won]),
    explanation: `After giving away ${givenAway}, Kai has ${start - givenAway}. Winning ${won} more makes ${answer}.`,
    hint: "Follow the story in order: first subtract, then add.",
    flavor: "Story change"
  };
}

function makeGeometryPerimeterQuestion(gradeBand, difficulty) {
  const band = gradeIndex(gradeBand);
  const level = difficultyIndex(difficulty);

  if (difficulty === "hard") {
    const width = randomInt(3 + band, 6 + band + level);
    const length = randomInt(width + 2, width + 6 + band + level);
    const perimeter = 2 * (length + width);

    return {
      prompt: `A rectangle has perimeter ${perimeter} cm and width ${width} cm. What is its length?`,
      answer: length,
      options: buildNumericOptions(length, 2 + band, [perimeter - width, perimeter / 2]),
      explanation: `Half the perimeter is ${perimeter / 2}, so length + width = ${perimeter / 2}. Then ${length} = ${perimeter / 2} - ${width}.`,
      hint: "For a rectangle, half the perimeter equals length + width.",
      flavor: "Rectangle reasoning"
    };
  }

  const length = randomInt(4 + band, 8 + band + level);
  const width = randomInt(2 + band, 5 + band + level);
  const answer = 2 * (length + width);

  return {
    prompt: `What is the perimeter of a rectangle with length ${length} cm and width ${width} cm?`,
    answer,
    options: buildNumericOptions(answer, 2 + band + level, [length * width, length + width]),
    explanation: `A rectangle has two lengths and two widths, so the perimeter is ${length} + ${length} + ${width} + ${width} = ${answer}.`,
    hint: "Add all four sides, or use 2 x (length + width).",
    flavor: "Rectangle perimeter"
  };
}

function makeGeometrySquaresQuestion(gradeBand, difficulty) {
  const band = gradeIndex(gradeBand);
  const level = difficultyIndex(difficulty);
  const columns = randomInt(2 + level, 4 + band + level);
  const answer = 2 * (columns + 1);

  return {
    prompt: `${columns} unit squares are joined in a row to make a 1 by ${columns} rectangle. What is the perimeter of the whole shape?`,
    answer,
    options: buildNumericOptions(answer, 2, [columns * 4, columns + 4]),
    explanation: `A row of ${columns} unit squares makes a rectangle with side lengths 1 and ${columns}. Its perimeter is 2 x (1 + ${columns}) = ${answer}.`,
    hint: "Treat the whole row as one rectangle, not as separate squares.",
    flavor: "Joined squares"
  };
}

function makeCountingHandshakeQuestion(gradeBand, difficulty) {
  const band = gradeIndex(gradeBand);
  const level = difficultyIndex(difficulty);
  const children = randomInt(3 + band + level, 5 + band + level);
  const answer = (children * (children - 1)) / 2;

  return {
    prompt: `${children} children each shake hands with every other child exactly once. How many handshakes happen?`,
    answer,
    options: buildNumericOptions(answer, Math.max(1, children - 2), [children * (children - 1), children + (children - 1)]),
    explanation: `The first child has ${children - 1} handshakes, the next adds ${children - 2}, and so on. That totals ${answer}.`,
    hint: "Count each pair once, not twice.",
    flavor: "Pair counting"
  };
}

function makeCountingDigitsQuestion(gradeBand, difficulty) {
  const digitSets = {
    early: [1, 2, 3],
    middle: [1, 3, 5, 7],
    upper: difficulty === "hard" ? [1, 2, 4, 6, 8] : [2, 4, 6, 8]
  };
  const digits = digitSets[gradeBand];
  const length = gradeBand === "upper" && difficulty === "hard" ? 3 : 2;
  let answer = 1;

  for (let index = 0; index < length; index += 1) {
    answer *= digits.length - index;
  }

  return {
    prompt: `How many different ${length}-digit numbers can be made from the digits ${digits.join(", ")} if no digit is repeated?`,
    answer,
    options: buildNumericOptions(answer, digits.length - 1, [digits.length ** length, digits.length + length]),
    explanation: `There are ${digits.length} choices for the first digit, then ${digits.length - 1} for the next one${length === 3 ? `, and ${digits.length - 2} for the third` : ""}. That makes ${answer}.`,
    hint: "After you choose one digit, there is one fewer choice left.",
    flavor: "Arrangement counting"
  };
}

function makeDivisibilityRemainderQuestion(gradeBand, difficulty) {
  const band = gradeIndex(gradeBand);
  const level = difficultyIndex(difficulty);
  const divisor = randomInt(3 + Math.min(level, 1), 5 + band + level);
  const remainder = randomInt(1, divisor - 1);
  const base = divisor * randomInt(2 + band, 5 + band + level);
  const answer = base + remainder;
  const distractors = [
    answer,
    base,
    base + remainder + 1,
    base + divisor - 1
  ].filter((option) => option !== answer);

  return {
    prompt: `Which number leaves remainder ${remainder} when divided by ${divisor}?`,
    answer,
    options: buildChoiceOptions(answer, distractors),
    explanation: `${answer} = ${divisor} x ${Math.floor(answer / divisor)} + ${remainder}, so its remainder is ${remainder}.`,
    hint: "A number with remainder r is just a multiple of the divisor plus r.",
    flavor: "Remainders"
  };
}

function makeDivisibilityMultiplesQuestion(gradeBand, difficulty) {
  const band = gradeIndex(gradeBand);
  const level = difficultyIndex(difficulty);
  const divisor = choice([3, 4, 5, 6, 9].filter((value) => value <= 6 + band + level * 2));
  const limit = randomInt(20 + band * 8, 36 + band * 10 + level * 8);
  const answer = Math.floor(limit / divisor);

  return {
    prompt: `How many multiples of ${divisor} are there from 1 to ${limit}?`,
    answer,
    options: buildNumericOptions(answer, 2, [Math.ceil(limit / divisor), answer + divisor]),
    explanation: `The multiples are ${divisor}, ${divisor * 2}, ${divisor * 3}, and so on up to ${divisor * answer}. So there are ${answer} of them.`,
    hint: `Find the largest whole number k so that ${divisor} x k is not bigger than ${limit}.`,
    flavor: "Multiples"
  };
}

function makeMeasurementTimeQuestion(gradeBand, difficulty) {
  const band = gradeIndex(gradeBand);
  const level = difficultyIndex(difficulty);
  const startHour = randomInt(1 + band, 7 + band);
  const startMinute = choice([0, 5, 10, 15, 20, 25, 30, 35, 40, 45]);
  const addedMinutes = choice([20, 25, 30, 35, 40, 45, 50, 55, 60, 70].slice(level, level + 5));
  const totalMinutes = startHour * 60 + startMinute + addedMinutes;
  const answerHour = Math.floor(totalMinutes / 60);
  const answerMinute = totalMinutes % 60;
  const answer = `${answerHour}:${String(answerMinute).padStart(2, "0")}`;
  const wrongOne = `${answerHour}:${String((answerMinute + 10) % 60).padStart(2, "0")}`;
  const wrongTwo = `${answerHour + 1}:${String(answerMinute).padStart(2, "0")}`;
  const wrongThree = `${Math.max(1, answerHour - 1)}:${String(answerMinute).padStart(2, "0")}`;

  return {
    prompt: `A game starts at ${startHour}:${String(startMinute).padStart(2, "0")} and lasts ${addedMinutes} minutes. When does it end?`,
    answer,
    options: buildChoiceOptions(answer, [wrongOne, wrongTwo, wrongThree]),
    explanation: `${addedMinutes} minutes after ${startHour}:${String(startMinute).padStart(2, "0")} is ${answer}.`,
    hint: "Add the minutes first and trade 60 minutes for 1 hour when needed.",
    flavor: "Elapsed time"
  };
}

function makeMeasurementMoneyQuestion(gradeBand, difficulty) {
  const values = gradeBand === "early" ? [1, 5, 10] : [1, 5, 10, 25];
  const coin = choice(values);
  const count = randomInt(3 + difficultyIndex(difficulty), 7 + gradeIndex(gradeBand) + difficultyIndex(difficulty));
  const extra = choice(values.filter((value) => value !== coin));
  const answer = coin * count + extra;

  return {
    prompt: `A jar has ${count} coins worth ${coin} cents each and 1 more coin worth ${extra} cents. How many cents are in the jar?`,
    answer,
    options: buildNumericOptions(answer, coin, [coin * count, count + extra]),
    explanation: `${count} coins worth ${coin} cents make ${coin * count} cents. Add ${extra} cents to get ${answer}.`,
    hint: "Multiply the equal coins first, then add the different coin.",
    flavor: "Money total"
  };
}

function makeFractionsPartQuestion(gradeBand, difficulty) {
  const band = gradeIndex(gradeBand);
  const denominators = gradeBand === "early" ? [2, 3, 4] : gradeBand === "middle" ? [2, 3, 4, 5] : [2, 3, 4, 5, 6, 8];
  const denominator = choice(denominators);
  const multiplier = randomInt(2 + band, 4 + band + difficultyIndex(difficulty));
  const total = denominator * multiplier;
  const numerator = denominator === 2 ? 1 : randomInt(1, denominator - 1);
  const answer = (total / denominator) * numerator;

  return {
    prompt: `What is ${numerator}/${denominator} of ${total}?`,
    answer,
    options: buildNumericOptions(answer, Math.max(1, total / denominator), [total / denominator, total - answer]),
    explanation: `First find 1/${denominator} of ${total}, which is ${total / denominator}. Then take ${numerator} of those parts to get ${answer}.`,
    hint: "Find one equal part first, then count how many parts you need.",
    flavor: "Fraction of a whole"
  };
}

function makeFractionsLeftQuestion(gradeBand, difficulty) {
  const band = gradeIndex(gradeBand);
  const denominator = choice(gradeBand === "upper" ? [4, 5, 6, 8] : [3, 4, 5, 6]);
  const taken = randomInt(1, denominator - 2);
  const total = denominator * randomInt(3 + band, 5 + band + difficultyIndex(difficulty));
  const answer = total - (total / denominator) * taken;

  return {
    prompt: `A plate had ${total} fruit slices. Lina ate ${taken}/${denominator} of them. How many slices are left?`,
    answer,
    options: buildNumericOptions(answer, total / denominator, [total / denominator, total - denominator]),
    explanation: `${taken}/${denominator} of ${total} is ${(total / denominator) * taken}. Subtract that from ${total} to get ${answer} left.`,
    hint: "First find how many slices were eaten, then subtract from the total.",
    flavor: "Fraction remaining"
  };
}

const QUESTION_BANK = {
  pattern: [makePatternStepQuestion, makeAlternatingPatternQuestion],
  arithmetic: [makeArithmeticChainQuestion, makeMissingNumberQuestion],
  logic: [makeLogicLineQuestion, makeLogicTableQuestion],
  word: [makeWordBoxesQuestion, makeWordChangeQuestion],
  geometry: [makeGeometryPerimeterQuestion, makeGeometrySquaresQuestion],
  counting: [makeCountingHandshakeQuestion, makeCountingDigitsQuestion],
  divisibility: [makeDivisibilityRemainderQuestion, makeDivisibilityMultiplesQuestion],
  measurement: [makeMeasurementTimeQuestion, makeMeasurementMoneyQuestion],
  fractions: [makeFractionsPartQuestion, makeFractionsLeftQuestion]
};

function generateQuestion(gradeBand, topic, difficulty) {
  const pool = topic === "mixed"
    ? Object.entries(QUESTION_BANK).flatMap(([questionTopic, builders]) =>
        builders.map((builder) => ({ builder, questionTopic }))
      )
    : QUESTION_BANK[topic].map((builder) => ({ builder, questionTopic: topic }));

  const selection = choice(pool);
  const question = selection.builder(gradeBand, difficulty);

  return {
    ...question,
    topic: selection.questionTopic,
    gradeBand,
    difficulty
  };
}

function updateScoreboard() {
  scoreValue.textContent = state.score;
  streakValue.textContent = state.streak;
  badgeValue.textContent = state.badges;
}

function renderQuestion(question) {
  state.question = question;
  questionText.textContent = question.prompt;
  challengeMeta.textContent = `${labelTopic(question.topic)} • ${labelGradeBand(question.gradeBand)} • ${labelDifficulty(question.difficulty)}`;
  feedbackBox.textContent = `${question.hint} Topic: ${question.flavor}.`;
  feedbackBox.className = "feedback";
  answerGrid.innerHTML = "";
  answerGrid.dataset.locked = "false";

  question.options.forEach((option) => {
    const answerButton = answerButtonTemplate.content.firstElementChild.cloneNode(true);
    answerButton.textContent = option;
    answerButton.dataset.option = String(option);
    answerButton.addEventListener("click", () => handleAnswer(option, answerButton));
    answerGrid.appendChild(answerButton);
  });
}

function awardBadgeIfNeeded() {
  if (state.streak > 0 && state.streak % 3 === 0) {
    state.badges += 1;
  }
}

function handleAnswer(selectedOption, selectedButton) {
  if (!state.question || answerGrid.dataset.locked === "true") {
    return;
  }

  answerGrid.dataset.locked = "true";
  const answerKey = String(state.question.answer);
  const isCorrect = String(selectedOption) === answerKey;

  Array.from(answerGrid.children).forEach((button) => {
    if (button.dataset.option === answerKey) {
      button.classList.add("correct");
    }
  });

  if (isCorrect) {
    selectedButton.classList.add("correct");
    state.score += 10;
    state.streak += 1;
    awardBadgeIfNeeded();
    feedbackBox.textContent = `Correct. ${state.question.explanation}`;
    feedbackBox.className = "feedback good";
  } else {
    selectedButton.classList.add("wrong");
    state.streak = 0;
    feedbackBox.textContent = `Not this time. ${state.question.explanation}`;
    feedbackBox.className = "feedback try";
  }

  updateScoreboard();
}

function createAndRenderQuestion() {
  const gradeBand = document.getElementById("gradeBand").value;
  const topic = document.getElementById("topic").value;
  const difficulty = document.getElementById("difficulty").value;
  renderQuestion(generateQuestion(gradeBand, topic, difficulty));
}

practiceForm.addEventListener("submit", (event) => {
  event.preventDefault();
  createAndRenderQuestion();
});

nextQuestionButton.addEventListener("click", createAndRenderQuestion);

renderStrategies();
updateScoreboard();
createAndRenderQuestion();
