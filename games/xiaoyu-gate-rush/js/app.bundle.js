// Auto-generated offline bundle for Fish Gate Rush (compatible with file:/// and http://)
(function () {
"use strict";

// === Module: vendor/ts-fsrs/index.mjs ===
const __tsFsrs = (() => {
var State = /* @__PURE__ */ ((State2) => {
  State2[State2["New"] = 0] = "New";
  State2[State2["Learning"] = 1] = "Learning";
  State2[State2["Review"] = 2] = "Review";
  State2[State2["Relearning"] = 3] = "Relearning";
  return State2;
})(State || {});
var Rating = /* @__PURE__ */ ((Rating2) => {
  Rating2[Rating2["Manual"] = 0] = "Manual";
  Rating2[Rating2["Again"] = 1] = "Again";
  Rating2[Rating2["Hard"] = 2] = "Hard";
  Rating2[Rating2["Good"] = 3] = "Good";
  Rating2[Rating2["Easy"] = 4] = "Easy";
  return Rating2;
})(Rating || {});

class TypeConvert {
  static card(card) {
    return {
      ...card,
      state: TypeConvert.state(card.state),
      due: TypeConvert.time(card.due),
      last_review: card.last_review ? TypeConvert.time(card.last_review) : void 0
    };
  }
  static rating(value) {
    if (typeof value === "string") {
      const firstLetter = value.charAt(0).toUpperCase();
      const restOfString = value.slice(1).toLowerCase();
      const ret = Rating[`${firstLetter}${restOfString}`];
      if (ret === void 0) {
        throw new Error(`Invalid rating:[${value}]`);
      }
      return ret;
    } else if (typeof value === "number") {
      return value;
    }
    throw new Error(`Invalid rating:[${value}]`);
  }
  static state(value) {
    if (typeof value === "string") {
      const firstLetter = value.charAt(0).toUpperCase();
      const restOfString = value.slice(1).toLowerCase();
      const ret = State[`${firstLetter}${restOfString}`];
      if (ret === void 0) {
        throw new Error(`Invalid state:[${value}]`);
      }
      return ret;
    } else if (typeof value === "number") {
      return value;
    }
    throw new Error(`Invalid state:[${value}]`);
  }
  static time(value) {
    const date = new Date(value);
    if (typeof value === "object" && value !== null && !Number.isNaN(Date.parse(value) || +date)) {
      return date;
    } else if (typeof value === "string") {
      const timestamp = Date.parse(value);
      if (!Number.isNaN(timestamp)) {
        return new Date(timestamp);
      } else {
        throw new Error(`Invalid date:[${value}]`);
      }
    } else if (typeof value === "number") {
      return new Date(value);
    }
    throw new Error(`Invalid date:[${value}]`);
  }
  static review_log(log) {
    return {
      ...log,
      due: TypeConvert.time(log.due),
      rating: TypeConvert.rating(log.rating),
      state: TypeConvert.state(log.state),
      review: TypeConvert.time(log.review)
    };
  }
}

Date.prototype.scheduler = function(t, isDay) {
  return date_scheduler(this, t, isDay);
};
Date.prototype.diff = function(pre, unit) {
  return date_diff(this, pre, unit);
};
Date.prototype.format = function() {
  return formatDate(this);
};
Date.prototype.dueFormat = function(last_review, unit, timeUnit) {
  return show_diff_message(this, last_review, unit, timeUnit);
};
function date_scheduler(now, t, isDay) {
  return new Date(
    isDay ? TypeConvert.time(now).getTime() + t * 24 * 60 * 60 * 1e3 : TypeConvert.time(now).getTime() + t * 60 * 1e3
  );
}
function date_diff(now, pre, unit) {
  if (!now || !pre) {
    throw new Error("Invalid date");
  }
  const diff = TypeConvert.time(now).getTime() - TypeConvert.time(pre).getTime();
  let r = 0;
  switch (unit) {
    case "days":
      r = Math.floor(diff / (24 * 60 * 60 * 1e3));
      break;
    case "minutes":
      r = Math.floor(diff / (60 * 1e3));
      break;
  }
  return r;
}
function formatDate(dateInput) {
  const date = TypeConvert.time(dateInput);
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const seconds = date.getSeconds();
  return `${year}-${padZero(month)}-${padZero(day)} ${padZero(hours)}:${padZero(
    minutes
  )}:${padZero(seconds)}`;
}
function padZero(num) {
  return num < 10 ? `0${num}` : `${num}`;
}
const TIMEUNIT = [60, 60, 24, 31, 12];
const TIMEUNITFORMAT = ["second", "min", "hour", "day", "month", "year"];
function show_diff_message(due, last_review, unit, timeUnit = TIMEUNITFORMAT) {
  due = TypeConvert.time(due);
  last_review = TypeConvert.time(last_review);
  if (timeUnit.length !== TIMEUNITFORMAT.length) {
    timeUnit = TIMEUNITFORMAT;
  }
  let diff = due.getTime() - last_review.getTime();
  let i = 0;
  diff /= 1e3;
  for (i = 0; i < TIMEUNIT.length; i++) {
    if (diff < TIMEUNIT[i]) {
      break;
    } else {
      diff /= TIMEUNIT[i];
    }
  }
  return `${Math.floor(diff)}${unit ? timeUnit[i] : ""}`;
}
function fixDate(value) {
  return TypeConvert.time(value);
}
function fixState(value) {
  return TypeConvert.state(value);
}
function fixRating(value) {
  return TypeConvert.rating(value);
}
const Grades = Object.freeze([
  Rating.Again,
  Rating.Hard,
  Rating.Good,
  Rating.Easy
]);
const FUZZ_RANGES = [
  {
    start: 2.5,
    end: 7,
    factor: 0.15
  },
  {
    start: 7,
    end: 20,
    factor: 0.1
  },
  {
    start: 20,
    end: Infinity,
    factor: 0.05
  }
];
function get_fuzz_range(interval, elapsed_days, maximum_interval) {
  let delta = 1;
  for (const range of FUZZ_RANGES) {
    delta += range.factor * Math.max(Math.min(interval, range.end) - range.start, 0);
  }
  interval = Math.min(interval, maximum_interval);
  let min_ivl = Math.max(2, Math.round(interval - delta));
  const max_ivl = Math.min(Math.round(interval + delta), maximum_interval);
  if (interval > elapsed_days) {
    min_ivl = Math.max(min_ivl, elapsed_days + 1);
  }
  min_ivl = Math.min(min_ivl, max_ivl);
  return { min_ivl, max_ivl };
}
function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}
function dateDiffInDays(last, cur) {
  const utc1 = Date.UTC(
    last.getUTCFullYear(),
    last.getUTCMonth(),
    last.getUTCDate()
  );
  const utc2 = Date.UTC(
    cur.getUTCFullYear(),
    cur.getUTCMonth(),
    cur.getUTCDate()
  );
  return Math.floor(
    (utc2 - utc1) / 864e5
    /** 1000 * 60 * 60 * 24*/
  );
}

const ConvertStepUnitToMinutes = (step) => {
  const unit = step.slice(-1);
  const value = parseInt(step.slice(0, -1), 10);
  if (Number.isNaN(value) || !Number.isFinite(value) || value < 0) {
    throw new Error(`Invalid step value: ${step}`);
  }
  switch (unit) {
    case "m":
      return value;
    case "h":
      return value * 60;
    case "d":
      return value * 1440;
    default:
      throw new Error(`Invalid step unit: ${step}, expected m/h/d`);
  }
};
const BasicLearningStepsStrategy = (params, state, cur_step) => {
  const learning_steps = state === State.Relearning || state === State.Review ? params.relearning_steps : params.learning_steps;
  const steps_length = learning_steps.length;
  if (steps_length === 0 || cur_step >= steps_length) return {};
  const firstStep = learning_steps[0];
  const toMinutes = ConvertStepUnitToMinutes;
  const getAgainInterval = () => {
    return toMinutes(firstStep);
  };
  const getHardInterval = () => {
    if (steps_length === 1) return Math.round(toMinutes(firstStep) * 1.5);
    const nextStep = learning_steps[1];
    return Math.round((toMinutes(firstStep) + toMinutes(nextStep)) / 2);
  };
  const getStepInfo = (index) => {
    if (index < 0 || index >= steps_length) {
      return null;
    } else {
      return learning_steps[index];
    }
  };
  const getGoodMinutes = (step) => {
    return toMinutes(step);
  };
  const result = {};
  const step_info = getStepInfo(Math.max(0, cur_step));
  if (state === State.Review) {
    result[Rating.Again] = {
      scheduled_minutes: toMinutes(step_info),
      next_step: 0
    };
    return result;
  } else {
    result[Rating.Again] = {
      scheduled_minutes: getAgainInterval(),
      next_step: 0
    };
    result[Rating.Hard] = {
      scheduled_minutes: getHardInterval(),
      next_step: cur_step
    };
    const next_info = getStepInfo(cur_step + 1);
    if (next_info) {
      const nextMin = getGoodMinutes(next_info);
      if (nextMin) {
        result[Rating.Good] = {
          scheduled_minutes: Math.round(nextMin),
          next_step: cur_step + 1
        };
      }
    }
  }
  return result;
};

function DefaultInitSeedStrategy() {
  const time = this.review_time.getTime();
  const reps = this.current.reps;
  const mul = this.current.difficulty * this.current.stability;
  return `${time}_${reps}_${mul}`;
}
function GenSeedStrategyWithCardId(card_id_field) {
  return function() {
    const card_id = Reflect.get(this.current, card_id_field) ?? 0;
    const reps = this.current.reps;
    return String(card_id + reps || 0);
  };
}

var StrategyMode = /* @__PURE__ */ ((StrategyMode2) => {
  StrategyMode2["SCHEDULER"] = "Scheduler";
  StrategyMode2["LEARNING_STEPS"] = "LearningSteps";
  StrategyMode2["SEED"] = "Seed";
  return StrategyMode2;
})(StrategyMode || {});

class AbstractScheduler {
  last;
  current;
  review_time;
  next = /* @__PURE__ */ new Map();
  algorithm;
  strategies;
  elapsed_days = 0;
  // init
  constructor(card, now, algorithm, strategies) {
    this.algorithm = algorithm;
    this.last = TypeConvert.card(card);
    this.current = TypeConvert.card(card);
    this.review_time = TypeConvert.time(now);
    this.strategies = strategies;
    this.init();
  }
  checkGrade(grade) {
    if (!Number.isFinite(grade) || grade < 0 || grade > 4) {
      throw new Error(`Invalid grade "${grade}",expected 1-4`);
    }
  }
  init() {
    const { state, last_review } = this.current;
    let interval = 0;
    if (state !== State.New && last_review) {
      interval = dateDiffInDays(last_review, this.review_time);
    }
    this.current.last_review = this.review_time;
    this.elapsed_days = interval;
    this.current.elapsed_days = interval;
    this.current.reps += 1;
    let seed_strategy = DefaultInitSeedStrategy;
    if (this.strategies) {
      const custom_strategy = this.strategies.get(StrategyMode.SEED);
      if (custom_strategy) {
        seed_strategy = custom_strategy;
      }
    }
    this.algorithm.seed = seed_strategy.call(this);
  }
  preview() {
    return {
      [Rating.Again]: this.review(Rating.Again),
      [Rating.Hard]: this.review(Rating.Hard),
      [Rating.Good]: this.review(Rating.Good),
      [Rating.Easy]: this.review(Rating.Easy),
      [Symbol.iterator]: this.previewIterator.bind(this)
    };
  }
  *previewIterator() {
    for (const grade of Grades) {
      yield this.review(grade);
    }
  }
  review(grade) {
    const { state } = this.last;
    let item;
    this.checkGrade(grade);
    switch (state) {
      case State.New:
        item = this.newState(grade);
        break;
      case State.Learning:
      case State.Relearning:
        item = this.learningState(grade);
        break;
      case State.Review:
        item = this.reviewState(grade);
        break;
    }
    return item;
  }
  buildLog(rating) {
    const { last_review, due, elapsed_days } = this.last;
    return {
      rating,
      state: this.current.state,
      due: last_review || due,
      stability: this.current.stability,
      difficulty: this.current.difficulty,
      elapsed_days: this.elapsed_days,
      last_elapsed_days: elapsed_days,
      scheduled_days: this.current.scheduled_days,
      learning_steps: this.current.learning_steps,
      review: this.review_time
    };
  }
}

class Alea {
  c;
  s0;
  s1;
  s2;
  constructor(seed) {
    const mash = Mash();
    this.c = 1;
    this.s0 = mash(" ");
    this.s1 = mash(" ");
    this.s2 = mash(" ");
    if (seed == null) seed = Date.now();
    this.s0 -= mash(seed);
    if (this.s0 < 0) this.s0 += 1;
    this.s1 -= mash(seed);
    if (this.s1 < 0) this.s1 += 1;
    this.s2 -= mash(seed);
    if (this.s2 < 0) this.s2 += 1;
  }
  next() {
    const t = 2091639 * this.s0 + this.c * 23283064365386963e-26;
    this.s0 = this.s1;
    this.s1 = this.s2;
    this.c = t | 0;
    this.s2 = t - this.c;
    return this.s2;
  }
  set state(state) {
    this.c = state.c;
    this.s0 = state.s0;
    this.s1 = state.s1;
    this.s2 = state.s2;
  }
  get state() {
    return {
      c: this.c,
      s0: this.s0,
      s1: this.s1,
      s2: this.s2
    };
  }
}
function Mash() {
  let n = 4022871197;
  return function mash(data) {
    data = String(data);
    for (let i = 0; i < data.length; i++) {
      n += data.charCodeAt(i);
      let h = 0.02519603282416938 * n;
      n = h >>> 0;
      h -= n;
      h *= n;
      n = h >>> 0;
      h -= n;
      n += h * 4294967296;
    }
    return (n >>> 0) * 23283064365386963e-26;
  };
}
function alea(seed) {
  const xg = new Alea(seed);
  const prng = () => xg.next();
  prng.int32 = () => xg.next() * 4294967296 | 0;
  prng.double = () => prng() + (prng() * 2097152 | 0) * 11102230246251565e-32;
  prng.state = () => xg.state;
  prng.importState = (state) => {
    xg.state = state;
    return prng;
  };
  return prng;
}

const version="5.2.3";

const default_request_retention = 0.9;
const default_maximum_interval = 36500;
const default_enable_fuzz = false;
const default_enable_short_term = true;
const default_learning_steps = Object.freeze([
  "1m",
  "10m"
]);
const default_relearning_steps = Object.freeze([
  "10m"
]);
const FSRSVersion = `v${version} using FSRS-6.0`;
const S_MIN = 1e-3;
const S_MAX = 36500;
const INIT_S_MAX = 100;
const FSRS5_DEFAULT_DECAY = 0.5;
const FSRS6_DEFAULT_DECAY = 0.1542;
const default_w = Object.freeze([
  0.212,
  1.2931,
  2.3065,
  8.2956,
  6.4133,
  0.8334,
  3.0194,
  1e-3,
  1.8722,
  0.1666,
  0.796,
  1.4835,
  0.0614,
  0.2629,
  1.6483,
  0.6014,
  1.8729,
  0.5425,
  0.0912,
  0.0658,
  FSRS6_DEFAULT_DECAY
]);
const W17_W18_Ceiling = 2;
const CLAMP_PARAMETERS = (w17_w18_ceiling, enable_short_term = default_enable_short_term) => [
  [S_MIN, INIT_S_MAX],
  [S_MIN, INIT_S_MAX],
  [S_MIN, INIT_S_MAX],
  [S_MIN, INIT_S_MAX],
  [1, 10],
  [1e-3, 4],
  [1e-3, 4],
  [1e-3, 0.75],
  [0, 4.5],
  [0, 0.8],
  [1e-3, 3.5],
  [1e-3, 5],
  [1e-3, 0.25],
  [1e-3, 0.9],
  [0, 4],
  [0, 1],
  [1, 6],
  [0, w17_w18_ceiling],
  [0, w17_w18_ceiling],
  [
    enable_short_term ? 0.01 : 0,
    0.8
  ],
  [0.1, 0.8]
];

const clipParameters = (parameters, numRelearningSteps, enableShortTerm = default_enable_short_term) => {
  let w17_w18_ceiling = W17_W18_Ceiling;
  if (Math.max(0, numRelearningSteps) > 1) {
    const value = -(Math.log(parameters[11]) + Math.log(Math.pow(2, parameters[13]) - 1) + parameters[14] * 0.3) / numRelearningSteps;
    w17_w18_ceiling = clamp(+value.toFixed(8), 0.01, 2);
  }
  const clip = CLAMP_PARAMETERS(w17_w18_ceiling, enableShortTerm).slice(
    0,
    parameters.length
  );
  return clip.map(
    ([min, max], index) => clamp(parameters[index] || 0, min, max)
  );
};
const checkParameters = (parameters) => {
  const invalid = parameters.find(
    (param) => !Number.isFinite(param) && !Number.isNaN(param)
  );
  if (invalid !== void 0) {
    throw Error(`Non-finite or NaN value in parameters ${parameters}`);
  } else if (![17, 19, 21].includes(parameters.length)) {
    throw Error(
      `Invalid parameter length: ${parameters.length}. Must be 17, 19 or 21 for FSRSv4, 5 and 6 respectively.`
    );
  }
  return parameters;
};
const migrateParameters = (parameters, numRelearningSteps = 0, enableShortTerm = default_enable_short_term) => {
  if (parameters === void 0) {
    return [...default_w];
  }
  switch (parameters.length) {
    case 21:
      return clipParameters(
        Array.from(parameters),
        numRelearningSteps,
        enableShortTerm
      );
    case 19:
      console.debug("[FSRS-6]auto fill w from 19 to 21 length");
      return clipParameters(
        Array.from(parameters),
        numRelearningSteps,
        enableShortTerm
      ).concat([0, FSRS5_DEFAULT_DECAY]);
    case 17: {
      const w = clipParameters(
        Array.from(parameters),
        numRelearningSteps,
        enableShortTerm
      );
      w[4] = +(w[5] * 2 + w[4]).toFixed(8);
      w[5] = +(Math.log(w[5] * 3 + 1) / 3).toFixed(8);
      w[6] = +(w[6] + 0.5).toFixed(8);
      console.debug("[FSRS-6]auto fill w from 17 to 21 length");
      return w.concat([0, 0, 0, FSRS5_DEFAULT_DECAY]);
    }
    default:
      console.warn("[FSRS]Invalid parameters length, using default parameters");
      return [...default_w];
  }
};
const generatorParameters = (props) => {
  const learning_steps = Array.isArray(props?.learning_steps) ? props.learning_steps : default_learning_steps;
  const relearning_steps = Array.isArray(props?.relearning_steps) ? props.relearning_steps : default_relearning_steps;
  const enable_short_term = props?.enable_short_term ?? default_enable_short_term;
  const w = migrateParameters(
    props?.w,
    relearning_steps.length,
    enable_short_term
  );
  return {
    request_retention: props?.request_retention || default_request_retention,
    maximum_interval: props?.maximum_interval || default_maximum_interval,
    w,
    enable_fuzz: props?.enable_fuzz ?? default_enable_fuzz,
    enable_short_term,
    learning_steps,
    relearning_steps
  };
};
function createEmptyCard(now, afterHandler) {
  const emptyCard = {
    due: now ? TypeConvert.time(now) : /* @__PURE__ */ new Date(),
    stability: 0,
    difficulty: 0,
    elapsed_days: 0,
    scheduled_days: 0,
    reps: 0,
    lapses: 0,
    learning_steps: 0,
    state: State.New,
    last_review: void 0
  };
  if (afterHandler && typeof afterHandler === "function") {
    return afterHandler(emptyCard);
  } else {
    return emptyCard;
  }
}

const computeDecayFactor = (decayOrParams) => {
  const decay = typeof decayOrParams === "number" ? -decayOrParams : -decayOrParams[20];
  const factor = Math.exp(Math.pow(decay, -1) * Math.log(0.9)) - 1;
  return { decay, factor: +factor.toFixed(8) };
};
function forgetting_curve(decayOrParams, elapsed_days, stability) {
  const { decay, factor } = computeDecayFactor(decayOrParams);
  return +Math.pow(1 + factor * elapsed_days / stability, decay).toFixed(8);
}
class FSRSAlgorithm {
  param;
  intervalModifier;
  _seed;
  constructor(params) {
    this.param = new Proxy(
      generatorParameters(params),
      this.params_handler_proxy()
    );
    this.intervalModifier = this.calculate_interval_modifier(
      this.param.request_retention
    );
    this.forgetting_curve = forgetting_curve.bind(this, this.param.w);
  }
  get interval_modifier() {
    return this.intervalModifier;
  }
  set seed(seed) {
    this._seed = seed;
  }
  /**
   * @see https://github.com/open-spaced-repetition/fsrs4anki/wiki/The-Algorithm#fsrs-5
   *
   * The formula used is: $$I(r,s) = (r^{\frac{1}{DECAY}} - 1) / FACTOR \times s$$
   * @param request_retention 0<request_retention<=1,Requested retention rate
   * @throws {Error} Requested retention rate should be in the range (0,1]
   */
  calculate_interval_modifier(request_retention) {
    if (request_retention <= 0 || request_retention > 1) {
      throw new Error("Requested retention rate should be in the range (0,1]");
    }
    const { decay, factor } = computeDecayFactor(this.param.w);
    return +((Math.pow(request_retention, 1 / decay) - 1) / factor).toFixed(8);
  }
  /**
   * Get the parameters of the algorithm.
   */
  get parameters() {
    return this.param;
  }
  /**
   * Set the parameters of the algorithm.
   * @param params Partial<FSRSParameters>
   */
  set parameters(params) {
    this.update_parameters(params);
  }
  params_handler_proxy() {
    const _this = this;
    return {
      set: function(target, prop, value) {
        if (prop === "request_retention" && Number.isFinite(value)) {
          _this.intervalModifier = _this.calculate_interval_modifier(
            Number(value)
          );
        } else if (prop === "w") {
          value = migrateParameters(
            value,
            target.relearning_steps.length,
            target.enable_short_term
          );
          _this.forgetting_curve = forgetting_curve.bind(this, value);
          _this.intervalModifier = _this.calculate_interval_modifier(
            Number(target.request_retention)
          );
        }
        Reflect.set(target, prop, value);
        return true;
      }
    };
  }
  update_parameters(params) {
    const _params = generatorParameters(params);
    for (const key in _params) {
      const paramKey = key;
      this.param[paramKey] = _params[paramKey];
    }
  }
  /**
     * The formula used is :
     * $$ S_0(G) = w_{G-1}$$
     * $$S_0 = \max \lbrace S_0,0.1\rbrace $$
  
     * @param g Grade (rating at Anki) [1.again,2.hard,3.good,4.easy]
     * @return Stability (interval when R=90%)
     */
  init_stability(g) {
    return Math.max(this.param.w[g - 1], 0.1);
  }
  /**
   * The formula used is :
   * $$D_0(G) = w_4 - e^{(G-1) \cdot w_5} + 1 $$
   * $$D_0 = \min \lbrace \max \lbrace D_0(G),1 \rbrace,10 \rbrace$$
   * where the $$D_0(1)=w_4$$ when the first rating is good.
   *
   * @param {Grade} g Grade (rating at Anki) [1.again,2.hard,3.good,4.easy]
   * @return {number} Difficulty $$D \in [1,10]$$
   */
  init_difficulty(g) {
    const d = this.param.w[4] - Math.exp((g - 1) * this.param.w[5]) + 1;
    return +d.toFixed(8);
  }
  /**
   * If fuzzing is disabled or ivl is less than 2.5, it returns the original interval.
   * @param {number} ivl - The interval to be fuzzed.
   * @param {number} elapsed_days t days since the last review
   * @return {number} - The fuzzed interval.
   **/
  apply_fuzz(ivl, elapsed_days) {
    if (!this.param.enable_fuzz || ivl < 2.5) return Math.round(ivl);
    const generator = alea(this._seed);
    const fuzz_factor = generator();
    const { min_ivl, max_ivl } = get_fuzz_range(
      ivl,
      elapsed_days,
      this.param.maximum_interval
    );
    return Math.floor(fuzz_factor * (max_ivl - min_ivl + 1) + min_ivl);
  }
  /**
   *   @see The formula used is : {@link FSRSAlgorithm.calculate_interval_modifier}
   *   @param {number} s - Stability (interval when R=90%)
   *   @param {number} elapsed_days t days since the last review
   */
  next_interval(s, elapsed_days) {
    const newInterval = Math.min(
      Math.max(1, Math.round(s * this.intervalModifier)),
      this.param.maximum_interval
    );
    return this.apply_fuzz(newInterval, elapsed_days);
  }
  /**
   * @see https://github.com/open-spaced-repetition/fsrs4anki/issues/697
   */
  linear_damping(delta_d, old_d) {
    return +(delta_d * (10 - old_d) / 9).toFixed(8);
  }
  /**
   * The formula used is :
   * $$\text{delta}_d = -w_6 \cdot (g - 3)$$
   * $$\text{next}_d = D + \text{linear damping}(\text{delta}_d , D)$$
   * $$D^\prime(D,R) = w_7 \cdot D_0(4) +(1 - w_7) \cdot \text{next}_d$$
   * @param {number} d Difficulty $$D \in [1,10]$$
   * @param {Grade} g Grade (rating at Anki) [1.again,2.hard,3.good,4.easy]
   * @return {number} $$\text{next}_D$$
   */
  next_difficulty(d, g) {
    const delta_d = -this.param.w[6] * (g - 3);
    const next_d = d + this.linear_damping(delta_d, d);
    return clamp(
      this.mean_reversion(this.init_difficulty(Rating.Easy), next_d),
      1,
      10
    );
  }
  /**
   * The formula used is :
   * $$w_7 \cdot \text{init} +(1 - w_7) \cdot \text{current}$$
   * @param {number} init $$w_2 : D_0(3) = w_2 + (R-2) \cdot w_3= w_2$$
   * @param {number} current $$D - w_6 \cdot (R - 2)$$
   * @return {number} difficulty
   */
  mean_reversion(init, current) {
    return +(this.param.w[7] * init + (1 - this.param.w[7]) * current).toFixed(
      8
    );
  }
  /**
   * The formula used is :
   * $$S^\prime_r(D,S,R,G) = S\cdot(e^{w_8}\cdot (11-D)\cdot S^{-w_9}\cdot(e^{w_{10}\cdot(1-R)}-1)\cdot w_{15}(\text{if} G=2) \cdot w_{16}(\text{if} G=4)+1)$$
   * @param {number} d Difficulty D \in [1,10]
   * @param {number} s Stability (interval when R=90%)
   * @param {number} r Retrievability (probability of recall)
   * @param {Grade} g Grade (Rating[0.again,1.hard,2.good,3.easy])
   * @return {number} S^\prime_r new stability after recall
   */
  next_recall_stability(d, s, r, g) {
    const hard_penalty = Rating.Hard === g ? this.param.w[15] : 1;
    const easy_bound = Rating.Easy === g ? this.param.w[16] : 1;
    return +clamp(
      s * (1 + Math.exp(this.param.w[8]) * (11 - d) * Math.pow(s, -this.param.w[9]) * (Math.exp((1 - r) * this.param.w[10]) - 1) * hard_penalty * easy_bound),
      S_MIN,
      36500
    ).toFixed(8);
  }
  /**
   * The formula used is :
   * $$S^\prime_f(D,S,R) = w_{11}\cdot D^{-w_{12}}\cdot ((S+1)^{w_{13}}-1) \cdot e^{w_{14}\cdot(1-R)}$$
   * enable_short_term = true : $$S^\prime_f \in \min \lbrace \max \lbrace S^\prime_f,0.01\rbrace, \frac{S}{e^{w_{17} \cdot w_{18}}} \rbrace$$
   * enable_short_term = false : $$S^\prime_f \in \min \lbrace \max \lbrace S^\prime_f,0.01\rbrace, S \rbrace$$
   * @param {number} d Difficulty D \in [1,10]
   * @param {number} s Stability (interval when R=90%)
   * @param {number} r Retrievability (probability of recall)
   * @return {number} S^\prime_f new stability after forgetting
   */
  next_forget_stability(d, s, r) {
    return +clamp(
      this.param.w[11] * Math.pow(d, -this.param.w[12]) * (Math.pow(s + 1, this.param.w[13]) - 1) * Math.exp((1 - r) * this.param.w[14]),
      S_MIN,
      36500
    ).toFixed(8);
  }
  /**
   * The formula used is :
   * $$S^\prime_s(S,G) = S \cdot e^{w_{17} \cdot (G-3+w_{18})}$$
   * @param {number} s Stability (interval when R=90%)
   * @param {Grade} g Grade (Rating[0.again,1.hard,2.good,3.easy])
   */
  next_short_term_stability(s, g) {
    const sinc = Math.pow(s, -this.param.w[19]) * Math.exp(this.param.w[17] * (g - 3 + this.param.w[18]));
    const maskedSinc = g >= 3 ? Math.max(sinc, 1) : sinc;
    return +clamp(s * maskedSinc, S_MIN, 36500).toFixed(8);
  }
  /**
   * The formula used is :
   * $$R(t,S) = (1 + \text{FACTOR} \times \frac{t}{9 \cdot S})^{\text{DECAY}}$$
   * @param {number} elapsed_days t days since the last review
   * @param {number} stability Stability (interval when R=90%)
   * @return {number} r Retrievability (probability of recall)
   */
  forgetting_curve;
  /**
   * Calculates the next state of memory based on the current state, time elapsed, and grade.
   *
   * @param memory_state - The current state of memory, which can be null.
   * @param t - The time elapsed since the last review.
   * @param {Rating} g Grade (Rating[0.Manual,1.Again,2.Hard,3.Good,4.Easy])
   * @returns The next state of memory with updated difficulty and stability.
   */
  next_state(memory_state, t, g) {
    const { difficulty: d, stability: s } = memory_state ?? {
      difficulty: 0,
      stability: 0
    };
    if (t < 0) {
      throw new Error(`Invalid delta_t "${t}"`);
    }
    if (g < 0 || g > 4) {
      throw new Error(`Invalid grade "${g}"`);
    }
    if (d === 0 && s === 0) {
      return {
        difficulty: clamp(this.init_difficulty(g), 1, 10),
        stability: this.init_stability(g)
      };
    }
    if (g === 0) {
      return {
        difficulty: d,
        stability: s
      };
    }
    if (d < 1 || s < S_MIN) {
      throw new Error(
        `Invalid memory state { difficulty: ${d}, stability: ${s} }`
      );
    }
    const r = this.forgetting_curve(t, s);
    const s_after_success = this.next_recall_stability(d, s, r, g);
    const s_after_fail = this.next_forget_stability(d, s, r);
    const s_after_short_term = this.next_short_term_stability(s, g);
    let new_s = s_after_success;
    if (g === 1) {
      let [w_17, w_18] = [0, 0];
      if (this.param.enable_short_term) {
        w_17 = this.param.w[17];
        w_18 = this.param.w[18];
      }
      const next_s_min = s / Math.exp(w_17 * w_18);
      new_s = clamp(+next_s_min.toFixed(8), S_MIN, s_after_fail);
    }
    if (t === 0 && this.param.enable_short_term) {
      new_s = s_after_short_term;
    }
    const new_d = this.next_difficulty(d, g);
    return { difficulty: new_d, stability: new_s };
  }
}

class BasicScheduler extends AbstractScheduler {
  learningStepsStrategy;
  constructor(card, now, algorithm, strategies) {
    super(card, now, algorithm, strategies);
    let learningStepStrategy = BasicLearningStepsStrategy;
    if (this.strategies) {
      const custom_strategy = this.strategies.get(StrategyMode.LEARNING_STEPS);
      if (custom_strategy) {
        learningStepStrategy = custom_strategy;
      }
    }
    this.learningStepsStrategy = learningStepStrategy;
  }
  getLearningInfo(card, grade) {
    const parameters = this.algorithm.parameters;
    card.learning_steps = card.learning_steps || 0;
    const steps_strategy = this.learningStepsStrategy(
      parameters,
      card.state,
      // In the original learning steps setup (Again = 5m, Hard = 10m, Good = FSRS),
      // not adding 1 can cause slight variations in the memory state’s ds.
      this.current.state === State.Learning && grade !== Rating.Again && grade !== Rating.Hard ? card.learning_steps + 1 : card.learning_steps
    );
    const scheduled_minutes = Math.max(
      0,
      steps_strategy[grade]?.scheduled_minutes ?? 0
    );
    const next_steps = Math.max(0, steps_strategy[grade]?.next_step ?? 0);
    return {
      scheduled_minutes,
      next_steps
    };
  }
  /**
   * @description This function applies the learning steps based on the current card's state and grade.
   */
  applyLearningSteps(nextCard, grade, to_state) {
    const { scheduled_minutes, next_steps } = this.getLearningInfo(
      this.current,
      grade
    );
    if (scheduled_minutes > 0 && scheduled_minutes < 1440) {
      nextCard.learning_steps = next_steps;
      nextCard.scheduled_days = 0;
      nextCard.state = to_state;
      nextCard.due = date_scheduler(
        this.review_time,
        Math.round(scheduled_minutes),
        false
        /** true:days false: minute */
      );
    } else {
      nextCard.state = State.Review;
      if (scheduled_minutes >= 1440) {
        nextCard.learning_steps = next_steps;
        nextCard.due = date_scheduler(
          this.review_time,
          Math.round(scheduled_minutes),
          false
          /** true:days false: minute */
        );
        nextCard.scheduled_days = Math.floor(scheduled_minutes / 1440);
      } else {
        nextCard.learning_steps = 0;
        const interval = this.algorithm.next_interval(
          nextCard.stability,
          this.elapsed_days
        );
        nextCard.scheduled_days = interval;
        nextCard.due = date_scheduler(this.review_time, interval, true);
      }
    }
  }
  newState(grade) {
    const exist = this.next.get(grade);
    if (exist) {
      return exist;
    }
    const next = TypeConvert.card(this.current);
    next.difficulty = clamp(this.algorithm.init_difficulty(grade), 1, 10);
    next.stability = this.algorithm.init_stability(grade);
    this.applyLearningSteps(next, grade, State.Learning);
    const item = {
      card: next,
      log: this.buildLog(grade)
    };
    this.next.set(grade, item);
    return item;
  }
  learningState(grade) {
    const exist = this.next.get(grade);
    if (exist) {
      return exist;
    }
    const { state, difficulty, stability } = this.last;
    const next = TypeConvert.card(this.current);
    next.difficulty = this.algorithm.next_difficulty(difficulty, grade);
    next.stability = this.algorithm.next_short_term_stability(stability, grade);
    this.applyLearningSteps(
      next,
      grade,
      state
      /** Learning or Relearning */
    );
    const item = {
      card: next,
      log: this.buildLog(grade)
    };
    this.next.set(grade, item);
    return item;
  }
  reviewState(grade) {
    const exist = this.next.get(grade);
    if (exist) {
      return exist;
    }
    const interval = this.elapsed_days;
    const { difficulty, stability } = this.last;
    const retrievability = this.algorithm.forgetting_curve(interval, stability);
    const next_again = TypeConvert.card(this.current);
    const next_hard = TypeConvert.card(this.current);
    const next_good = TypeConvert.card(this.current);
    const next_easy = TypeConvert.card(this.current);
    this.next_ds(
      next_again,
      next_hard,
      next_good,
      next_easy,
      difficulty,
      stability,
      retrievability
    );
    this.next_interval(next_hard, next_good, next_easy, interval);
    this.next_state(next_hard, next_good, next_easy);
    this.applyLearningSteps(next_again, Rating.Again, State.Relearning);
    next_again.lapses += 1;
    const item_again = {
      card: next_again,
      log: this.buildLog(Rating.Again)
    };
    const item_hard = {
      card: next_hard,
      log: super.buildLog(Rating.Hard)
    };
    const item_good = {
      card: next_good,
      log: super.buildLog(Rating.Good)
    };
    const item_easy = {
      card: next_easy,
      log: super.buildLog(Rating.Easy)
    };
    this.next.set(Rating.Again, item_again);
    this.next.set(Rating.Hard, item_hard);
    this.next.set(Rating.Good, item_good);
    this.next.set(Rating.Easy, item_easy);
    return this.next.get(grade);
  }
  /**
   * Review next_ds
   */
  next_ds(next_again, next_hard, next_good, next_easy, difficulty, stability, retrievability) {
    next_again.difficulty = this.algorithm.next_difficulty(
      difficulty,
      Rating.Again
    );
    const nextSMin = stability / Math.exp(
      this.algorithm.parameters.w[17] * this.algorithm.parameters.w[18]
    );
    const s_after_fail = this.algorithm.next_forget_stability(
      difficulty,
      stability,
      retrievability
    );
    next_again.stability = clamp(+nextSMin.toFixed(8), S_MIN, s_after_fail);
    next_hard.difficulty = this.algorithm.next_difficulty(
      difficulty,
      Rating.Hard
    );
    next_hard.stability = this.algorithm.next_recall_stability(
      difficulty,
      stability,
      retrievability,
      Rating.Hard
    );
    next_good.difficulty = this.algorithm.next_difficulty(
      difficulty,
      Rating.Good
    );
    next_good.stability = this.algorithm.next_recall_stability(
      difficulty,
      stability,
      retrievability,
      Rating.Good
    );
    next_easy.difficulty = this.algorithm.next_difficulty(
      difficulty,
      Rating.Easy
    );
    next_easy.stability = this.algorithm.next_recall_stability(
      difficulty,
      stability,
      retrievability,
      Rating.Easy
    );
  }
  /**
   * Review next_interval
   */
  next_interval(next_hard, next_good, next_easy, interval) {
    let hard_interval, good_interval;
    hard_interval = this.algorithm.next_interval(next_hard.stability, interval);
    good_interval = this.algorithm.next_interval(next_good.stability, interval);
    hard_interval = Math.min(hard_interval, good_interval);
    good_interval = Math.max(good_interval, hard_interval + 1);
    const easy_interval = Math.max(
      this.algorithm.next_interval(next_easy.stability, interval),
      good_interval + 1
    );
    next_hard.scheduled_days = hard_interval;
    next_hard.due = date_scheduler(this.review_time, hard_interval, true);
    next_good.scheduled_days = good_interval;
    next_good.due = date_scheduler(this.review_time, good_interval, true);
    next_easy.scheduled_days = easy_interval;
    next_easy.due = date_scheduler(this.review_time, easy_interval, true);
  }
  /**
   * Review next_state
   */
  next_state(next_hard, next_good, next_easy) {
    next_hard.state = State.Review;
    next_hard.learning_steps = 0;
    next_good.state = State.Review;
    next_good.learning_steps = 0;
    next_easy.state = State.Review;
    next_easy.learning_steps = 0;
  }
}

class LongTermScheduler extends AbstractScheduler {
  newState(grade) {
    const exist = this.next.get(grade);
    if (exist) {
      return exist;
    }
    this.current.scheduled_days = 0;
    this.current.elapsed_days = 0;
    const next_again = TypeConvert.card(this.current);
    const next_hard = TypeConvert.card(this.current);
    const next_good = TypeConvert.card(this.current);
    const next_easy = TypeConvert.card(this.current);
    this.init_ds(next_again, next_hard, next_good, next_easy);
    const first_interval = 0;
    this.next_interval(
      next_again,
      next_hard,
      next_good,
      next_easy,
      first_interval
    );
    this.next_state(next_again, next_hard, next_good, next_easy);
    this.update_next(next_again, next_hard, next_good, next_easy);
    return this.next.get(grade);
  }
  init_ds(next_again, next_hard, next_good, next_easy) {
    next_again.difficulty = clamp(
      this.algorithm.init_difficulty(Rating.Again),
      1,
      10
    );
    next_again.stability = this.algorithm.init_stability(Rating.Again);
    next_hard.difficulty = clamp(
      this.algorithm.init_difficulty(Rating.Hard),
      1,
      10
    );
    next_hard.stability = this.algorithm.init_stability(Rating.Hard);
    next_good.difficulty = clamp(
      this.algorithm.init_difficulty(Rating.Good),
      1,
      10
    );
    next_good.stability = this.algorithm.init_stability(Rating.Good);
    next_easy.difficulty = clamp(
      this.algorithm.init_difficulty(Rating.Easy),
      1,
      10
    );
    next_easy.stability = this.algorithm.init_stability(Rating.Easy);
  }
  /**
   * @see https://github.com/open-spaced-repetition/ts-fsrs/issues/98#issuecomment-2241923194
   */
  learningState(grade) {
    return this.reviewState(grade);
  }
  reviewState(grade) {
    const exist = this.next.get(grade);
    if (exist) {
      return exist;
    }
    const interval = this.elapsed_days;
    const { difficulty, stability } = this.last;
    const retrievability = this.algorithm.forgetting_curve(interval, stability);
    const next_again = TypeConvert.card(this.current);
    const next_hard = TypeConvert.card(this.current);
    const next_good = TypeConvert.card(this.current);
    const next_easy = TypeConvert.card(this.current);
    this.next_ds(
      next_again,
      next_hard,
      next_good,
      next_easy,
      difficulty,
      stability,
      retrievability
    );
    this.next_interval(next_again, next_hard, next_good, next_easy, interval);
    this.next_state(next_again, next_hard, next_good, next_easy);
    next_again.lapses += 1;
    this.update_next(next_again, next_hard, next_good, next_easy);
    return this.next.get(grade);
  }
  /**
   * Review next_ds
   */
  next_ds(next_again, next_hard, next_good, next_easy, difficulty, stability, retrievability) {
    next_again.difficulty = this.algorithm.next_difficulty(
      difficulty,
      Rating.Again
    );
    const s_after_fail = this.algorithm.next_forget_stability(
      difficulty,
      stability,
      retrievability
    );
    next_again.stability = clamp(stability, S_MIN, s_after_fail);
    next_hard.difficulty = this.algorithm.next_difficulty(
      difficulty,
      Rating.Hard
    );
    next_hard.stability = this.algorithm.next_recall_stability(
      difficulty,
      stability,
      retrievability,
      Rating.Hard
    );
    next_good.difficulty = this.algorithm.next_difficulty(
      difficulty,
      Rating.Good
    );
    next_good.stability = this.algorithm.next_recall_stability(
      difficulty,
      stability,
      retrievability,
      Rating.Good
    );
    next_easy.difficulty = this.algorithm.next_difficulty(
      difficulty,
      Rating.Easy
    );
    next_easy.stability = this.algorithm.next_recall_stability(
      difficulty,
      stability,
      retrievability,
      Rating.Easy
    );
  }
  /**
   * Review/New next_interval
   */
  next_interval(next_again, next_hard, next_good, next_easy, interval) {
    let again_interval, hard_interval, good_interval, easy_interval;
    again_interval = this.algorithm.next_interval(
      next_again.stability,
      interval
    );
    hard_interval = this.algorithm.next_interval(next_hard.stability, interval);
    good_interval = this.algorithm.next_interval(next_good.stability, interval);
    easy_interval = this.algorithm.next_interval(next_easy.stability, interval);
    again_interval = Math.min(again_interval, hard_interval);
    hard_interval = Math.max(hard_interval, again_interval + 1);
    good_interval = Math.max(good_interval, hard_interval + 1);
    easy_interval = Math.max(easy_interval, good_interval + 1);
    next_again.scheduled_days = again_interval;
    next_again.due = date_scheduler(this.review_time, again_interval, true);
    next_hard.scheduled_days = hard_interval;
    next_hard.due = date_scheduler(this.review_time, hard_interval, true);
    next_good.scheduled_days = good_interval;
    next_good.due = date_scheduler(this.review_time, good_interval, true);
    next_easy.scheduled_days = easy_interval;
    next_easy.due = date_scheduler(this.review_time, easy_interval, true);
  }
  /**
   * Review/New next_state
   */
  next_state(next_again, next_hard, next_good, next_easy) {
    next_again.state = State.Review;
    next_again.learning_steps = 0;
    next_hard.state = State.Review;
    next_hard.learning_steps = 0;
    next_good.state = State.Review;
    next_good.learning_steps = 0;
    next_easy.state = State.Review;
    next_easy.learning_steps = 0;
  }
  update_next(next_again, next_hard, next_good, next_easy) {
    const item_again = {
      card: next_again,
      log: this.buildLog(Rating.Again)
    };
    const item_hard = {
      card: next_hard,
      log: super.buildLog(Rating.Hard)
    };
    const item_good = {
      card: next_good,
      log: super.buildLog(Rating.Good)
    };
    const item_easy = {
      card: next_easy,
      log: super.buildLog(Rating.Easy)
    };
    this.next.set(Rating.Again, item_again);
    this.next.set(Rating.Hard, item_hard);
    this.next.set(Rating.Good, item_good);
    this.next.set(Rating.Easy, item_easy);
  }
}

class Reschedule {
  fsrs;
  /**
   * Creates an instance of the `Reschedule` class.
   * @param fsrs - An instance of the FSRS class used for scheduling.
   */
  constructor(fsrs) {
    this.fsrs = fsrs;
  }
  /**
   * Replays a review for a card and determines the next review date based on the given rating.
   * @param card - The card being reviewed.
   * @param reviewed - The date the card was reviewed.
   * @param rating - The grade given to the card during the review.
   * @returns A `RecordLogItem` containing the updated card and review log.
   */
  replay(card, reviewed, rating) {
    return this.fsrs.next(card, reviewed, rating);
  }
  /**
   * Processes a manual review for a card, allowing for custom state, stability, difficulty, and due date.
   * @param card - The card being reviewed.
   * @param state - The state of the card after the review.
   * @param reviewed - The date the card was reviewed.
   * @param elapsed_days - The number of days since the last review.
   * @param stability - (Optional) The stability of the card.
   * @param difficulty - (Optional) The difficulty of the card.
   * @param due - (Optional) The due date for the next review.
   * @returns A `RecordLogItem` containing the updated card and review log.
   * @throws Will throw an error if the state or due date is not provided when required.
   */
  handleManualRating(card, state, reviewed, elapsed_days, stability, difficulty, due) {
    if (typeof state === "undefined") {
      throw new Error("reschedule: state is required for manual rating");
    }
    let log;
    let next_card;
    if (state === State.New) {
      log = {
        rating: Rating.Manual,
        state,
        due: due ?? reviewed,
        stability: card.stability,
        difficulty: card.difficulty,
        elapsed_days,
        last_elapsed_days: card.elapsed_days,
        scheduled_days: card.scheduled_days,
        learning_steps: card.learning_steps,
        review: reviewed
      };
      next_card = createEmptyCard(reviewed);
      next_card.last_review = reviewed;
    } else {
      if (typeof due === "undefined") {
        throw new Error("reschedule: due is required for manual rating");
      }
      const scheduled_days = date_diff(due, reviewed, "days");
      log = {
        rating: Rating.Manual,
        state: card.state,
        due: card.last_review || card.due,
        stability: card.stability,
        difficulty: card.difficulty,
        elapsed_days,
        last_elapsed_days: card.elapsed_days,
        scheduled_days: card.scheduled_days,
        learning_steps: card.learning_steps,
        review: reviewed
      };
      next_card = {
        ...card,
        state,
        due,
        last_review: reviewed,
        stability: stability || card.stability,
        difficulty: difficulty || card.difficulty,
        elapsed_days,
        scheduled_days,
        reps: card.reps + 1
      };
    }
    return { card: next_card, log };
  }
  /**
   * Reschedules a card based on its review history.
   *
   * @param current_card - The card to be rescheduled.
   * @param reviews - An array of review history objects.
   * @returns An array of record log items representing the rescheduling process.
   */
  reschedule(current_card, reviews) {
    const collections = [];
    let cur_card = createEmptyCard(current_card.due);
    for (const review of reviews) {
      let item;
      review.review = TypeConvert.time(review.review);
      if (review.rating === Rating.Manual) {
        let interval = 0;
        if (cur_card.state !== State.New && cur_card.last_review) {
          interval = date_diff(review.review, cur_card.last_review, "days");
        }
        item = this.handleManualRating(
          cur_card,
          review.state,
          review.review,
          interval,
          review.stability,
          review.difficulty,
          review.due ? TypeConvert.time(review.due) : void 0
        );
      } else {
        item = this.replay(cur_card, review.review, review.rating);
      }
      collections.push(item);
      cur_card = item.card;
    }
    return collections;
  }
  calculateManualRecord(current_card, now, record_log_item, update_memory) {
    if (!record_log_item) {
      return null;
    }
    const { card: reschedule_card, log } = record_log_item;
    const cur_card = TypeConvert.card(current_card);
    if (cur_card.due.getTime() === reschedule_card.due.getTime()) {
      return null;
    }
    cur_card.scheduled_days = date_diff(
      reschedule_card.due,
      cur_card.due,
      "days"
    );
    return this.handleManualRating(
      cur_card,
      reschedule_card.state,
      TypeConvert.time(now),
      log.elapsed_days,
      update_memory ? reschedule_card.stability : void 0,
      update_memory ? reschedule_card.difficulty : void 0,
      reschedule_card.due
    );
  }
}

class FSRS extends FSRSAlgorithm {
  strategyHandler = /* @__PURE__ */ new Map();
  Scheduler;
  constructor(param) {
    super(param);
    const { enable_short_term } = this.parameters;
    this.Scheduler = enable_short_term ? BasicScheduler : LongTermScheduler;
  }
  params_handler_proxy() {
    const _this = this;
    return {
      set: function(target, prop, value) {
        if (prop === "request_retention" && Number.isFinite(value)) {
          _this.intervalModifier = _this.calculate_interval_modifier(
            Number(value)
          );
        } else if (prop === "enable_short_term") {
          _this.Scheduler = value === true ? BasicScheduler : LongTermScheduler;
        } else if (prop === "w") {
          value = migrateParameters(
            value,
            target.relearning_steps.length,
            target.enable_short_term
          );
          _this.forgetting_curve = forgetting_curve.bind(this, value);
          _this.intervalModifier = _this.calculate_interval_modifier(
            Number(target.request_retention)
          );
        }
        Reflect.set(target, prop, value);
        return true;
      }
    };
  }
  useStrategy(mode, handler) {
    this.strategyHandler.set(mode, handler);
    return this;
  }
  clearStrategy(mode) {
    if (mode) {
      this.strategyHandler.delete(mode);
    } else {
      this.strategyHandler.clear();
    }
    return this;
  }
  getScheduler(card, now) {
    const schedulerStrategy = this.strategyHandler.get(
      StrategyMode.SCHEDULER
    );
    const Scheduler = schedulerStrategy || this.Scheduler;
    const instance = new Scheduler(card, now, this, this.strategyHandler);
    return instance;
  }
  /**
   * Display the collection of cards and logs for the four scenarios after scheduling the card at the current time.
   * @param card Card to be processed
   * @param now Current time or scheduled time
   * @param afterHandler Convert the result to another type. (Optional)
   * @example
   * ```typescript
   * const card: Card = createEmptyCard(new Date());
   * const f = fsrs();
   * const recordLog = f.repeat(card, new Date());
   * ```
   * @example
   * ```typescript
   * interface RevLogUnchecked
   *   extends Omit<ReviewLog, "due" | "review" | "state" | "rating"> {
   *   cid: string;
   *   due: Date | number;
   *   state: StateType;
   *   review: Date | number;
   *   rating: RatingType;
   * }
   *
   * interface RepeatRecordLog {
   *   card: CardUnChecked; //see method: createEmptyCard
   *   log: RevLogUnchecked;
   * }
   *
   * function repeatAfterHandler(recordLog: RecordLog) {
   *     const record: { [key in Grade]: RepeatRecordLog } = {} as {
   *       [key in Grade]: RepeatRecordLog;
   *     };
   *     for (const grade of Grades) {
   *       record[grade] = {
   *         card: {
   *           ...(recordLog[grade].card as Card & { cid: string }),
   *           due: recordLog[grade].card.due.getTime(),
   *           state: State[recordLog[grade].card.state] as StateType,
   *           last_review: recordLog[grade].card.last_review
   *             ? recordLog[grade].card.last_review!.getTime()
   *             : null,
   *         },
   *         log: {
   *           ...recordLog[grade].log,
   *           cid: (recordLog[grade].card as Card & { cid: string }).cid,
   *           due: recordLog[grade].log.due.getTime(),
   *           review: recordLog[grade].log.review.getTime(),
   *           state: State[recordLog[grade].log.state] as StateType,
   *           rating: Rating[recordLog[grade].log.rating] as RatingType,
   *         },
   *       };
   *     }
   *     return record;
   * }
   * const card: Card = createEmptyCard(new Date(), cardAfterHandler); //see method:  createEmptyCard
   * const f = fsrs();
   * const recordLog = f.repeat(card, new Date(), repeatAfterHandler);
   * ```
   */
  repeat(card, now, afterHandler) {
    const instance = this.getScheduler(card, now);
    const recordLog = instance.preview();
    if (afterHandler && typeof afterHandler === "function") {
      return afterHandler(recordLog);
    } else {
      return recordLog;
    }
  }
  /**
   * Display the collection of cards and logs for the card scheduled at the current time, after applying a specific grade rating.
   * @param card Card to be processed
   * @param now Current time or scheduled time
   * @param grade Rating of the review (Again, Hard, Good, Easy)
   * @param afterHandler Convert the result to another type. (Optional)
   * @example
   * ```typescript
   * const card: Card = createEmptyCard(new Date());
   * const f = fsrs();
   * const recordLogItem = f.next(card, new Date(), Rating.Again);
   * ```
   * @example
   * ```typescript
   * interface RevLogUnchecked
   *   extends Omit<ReviewLog, "due" | "review" | "state" | "rating"> {
   *   cid: string;
   *   due: Date | number;
   *   state: StateType;
   *   review: Date | number;
   *   rating: RatingType;
   * }
   *
   * interface NextRecordLog {
   *   card: CardUnChecked; //see method: createEmptyCard
   *   log: RevLogUnchecked;
   * }
   *
  function nextAfterHandler(recordLogItem: RecordLogItem) {
    const recordItem = {
      card: {
        ...(recordLogItem.card as Card & { cid: string }),
        due: recordLogItem.card.due.getTime(),
        state: State[recordLogItem.card.state] as StateType,
        last_review: recordLogItem.card.last_review
          ? recordLogItem.card.last_review!.getTime()
          : null,
      },
      log: {
        ...recordLogItem.log,
        cid: (recordLogItem.card as Card & { cid: string }).cid,
        due: recordLogItem.log.due.getTime(),
        review: recordLogItem.log.review.getTime(),
        state: State[recordLogItem.log.state] as StateType,
        rating: Rating[recordLogItem.log.rating] as RatingType,
      },
    };
    return recordItem
  }
   * const card: Card = createEmptyCard(new Date(), cardAfterHandler); //see method:  createEmptyCard
   * const f = fsrs();
   * const recordLogItem = f.repeat(card, new Date(), Rating.Again, nextAfterHandler);
   * ```
   */
  next(card, now, grade, afterHandler) {
    const instance = this.getScheduler(card, now);
    const g = TypeConvert.rating(grade);
    if (g === Rating.Manual) {
      throw new Error("Cannot review a manual rating");
    }
    const recordLogItem = instance.review(g);
    if (afterHandler && typeof afterHandler === "function") {
      return afterHandler(recordLogItem);
    } else {
      return recordLogItem;
    }
  }
  /**
   * Get the retrievability of the card
   * @param card  Card to be processed
   * @param now  Current time or scheduled time
   * @param format  default:true , Convert the result to another type. (Optional)
   * @returns  The retrievability of the card,if format is true, the result is a string, otherwise it is a number
   */
  get_retrievability(card, now, format = true) {
    const processedCard = TypeConvert.card(card);
    now = now ? TypeConvert.time(now) : /* @__PURE__ */ new Date();
    const t = processedCard.state !== State.New ? Math.max(date_diff(now, processedCard.last_review, "days"), 0) : 0;
    const r = processedCard.state !== State.New ? this.forgetting_curve(t, +processedCard.stability.toFixed(8)) : 0;
    return format ? `${(r * 100).toFixed(2)}%` : r;
  }
  /**
   *
   * @param card Card to be processed
   * @param log last review log
   * @param afterHandler Convert the result to another type. (Optional)
   * @example
   * ```typescript
   * const now = new Date();
   * const f = fsrs();
   * const emptyCardFormAfterHandler = createEmptyCard(now);
   * const repeatFormAfterHandler = f.repeat(emptyCardFormAfterHandler, now);
   * const { card, log } = repeatFormAfterHandler[Rating.Hard];
   * const rollbackFromAfterHandler = f.rollback(card, log);
   * ```
   *
   * @example
   * ```typescript
   * const now = new Date();
   * const f = fsrs();
   * const emptyCardFormAfterHandler = createEmptyCard(now, cardAfterHandler);  //see method: createEmptyCard
   * const repeatFormAfterHandler = f.repeat(emptyCardFormAfterHandler, now, repeatAfterHandler); //see method: fsrs.repeat()
   * const { card, log } = repeatFormAfterHandler[Rating.Hard];
   * const rollbackFromAfterHandler = f.rollback(card, log, cardAfterHandler);
   * ```
   */
  rollback(card, log, afterHandler) {
    const processedCard = TypeConvert.card(card);
    const processedLog = TypeConvert.review_log(log);
    if (processedLog.rating === Rating.Manual) {
      throw new Error("Cannot rollback a manual rating");
    }
    let last_due;
    let last_review;
    let last_lapses;
    switch (processedLog.state) {
      case State.New:
        last_due = processedLog.due;
        last_review = void 0;
        last_lapses = 0;
        break;
      case State.Learning:
      case State.Relearning:
      case State.Review:
        last_due = processedLog.review;
        last_review = processedLog.due;
        last_lapses = processedCard.lapses - (processedLog.rating === Rating.Again && processedLog.state === State.Review ? 1 : 0);
        break;
    }
    const prevCard = {
      ...processedCard,
      due: last_due,
      stability: processedLog.stability,
      difficulty: processedLog.difficulty,
      elapsed_days: processedLog.last_elapsed_days,
      scheduled_days: processedLog.scheduled_days,
      reps: Math.max(0, processedCard.reps - 1),
      lapses: Math.max(0, last_lapses),
      learning_steps: processedLog.learning_steps,
      state: processedLog.state,
      last_review
    };
    if (afterHandler && typeof afterHandler === "function") {
      return afterHandler(prevCard);
    } else {
      return prevCard;
    }
  }
  /**
   *
   * @param card Card to be processed
   * @param now Current time or scheduled time
   * @param reset_count Should the review count information(reps,lapses) be reset. (Optional)
   * @param afterHandler Convert the result to another type. (Optional)
   * @example
   * ```typescript
   * const now = new Date();
   * const f = fsrs();
   * const emptyCard = createEmptyCard(now);
   * const scheduling_cards = f.repeat(emptyCard, now);
   * const { card, log } = scheduling_cards[Rating.Hard];
   * const forgetCard = f.forget(card, new Date(), true);
   * ```
   *
   * @example
   * ```typescript
   * interface RepeatRecordLog {
   *   card: CardUnChecked; //see method: createEmptyCard
   *   log: RevLogUnchecked; //see method: fsrs.repeat()
   * }
   *
   * function forgetAfterHandler(recordLogItem: RecordLogItem): RepeatRecordLog {
   *     return {
   *       card: {
   *         ...(recordLogItem.card as Card & { cid: string }),
   *         due: recordLogItem.card.due.getTime(),
   *         state: State[recordLogItem.card.state] as StateType,
   *         last_review: recordLogItem.card.last_review
   *           ? recordLogItem.card.last_review!.getTime()
   *           : null,
   *       },
   *       log: {
   *         ...recordLogItem.log,
   *         cid: (recordLogItem.card as Card & { cid: string }).cid,
   *         due: recordLogItem.log.due.getTime(),
   *         review: recordLogItem.log.review.getTime(),
   *         state: State[recordLogItem.log.state] as StateType,
   *         rating: Rating[recordLogItem.log.rating] as RatingType,
   *       },
   *     };
   * }
   * const now = new Date();
   * const f = fsrs();
   * const emptyCardFormAfterHandler = createEmptyCard(now, cardAfterHandler); //see method:  createEmptyCard
   * const repeatFormAfterHandler = f.repeat(emptyCardFormAfterHandler, now, repeatAfterHandler); //see method: fsrs.repeat()
   * const { card } = repeatFormAfterHandler[Rating.Hard];
   * const forgetFromAfterHandler = f.forget(card, date_scheduler(now, 1, true), false, forgetAfterHandler);
   * ```
   */
  forget(card, now, reset_count = false, afterHandler) {
    const processedCard = TypeConvert.card(card);
    now = TypeConvert.time(now);
    const scheduled_days = processedCard.state === State.New ? 0 : date_diff(now, processedCard.due, "days");
    const forget_log = {
      rating: Rating.Manual,
      state: processedCard.state,
      due: processedCard.due,
      stability: processedCard.stability,
      difficulty: processedCard.difficulty,
      elapsed_days: 0,
      last_elapsed_days: processedCard.elapsed_days,
      scheduled_days,
      learning_steps: processedCard.learning_steps,
      review: now
    };
    const forget_card = {
      ...processedCard,
      due: now,
      stability: 0,
      difficulty: 0,
      elapsed_days: 0,
      scheduled_days: 0,
      reps: reset_count ? 0 : processedCard.reps,
      lapses: reset_count ? 0 : processedCard.lapses,
      learning_steps: 0,
      state: State.New,
      last_review: processedCard.last_review
    };
    const recordLogItem = { card: forget_card, log: forget_log };
    if (afterHandler && typeof afterHandler === "function") {
      return afterHandler(recordLogItem);
    } else {
      return recordLogItem;
    }
  }
  /**
   * Reschedules the current card and returns the rescheduled collections and reschedule item.
   *
   * @template T - The type of the record log item.
   * @param {CardInput | Card} current_card - The current card to be rescheduled.
   * @param {Array<FSRSHistory>} reviews - The array of FSRSHistory objects representing the reviews.
   * @param {Partial<RescheduleOptions<T>>} options - The optional reschedule options.
   * @returns {IReschedule<T>} - The rescheduled collections and reschedule item.
   *
   * @example
   * ```typescript
   * const f = fsrs()
   * const grades: Grade[] = [Rating.Good, Rating.Good, Rating.Good, Rating.Good]
   * const reviews_at = [
   *   new Date(2024, 8, 13),
   *   new Date(2024, 8, 13),
   *   new Date(2024, 8, 17),
   *   new Date(2024, 8, 28),
   * ]
   *
   * const reviews: FSRSHistory[] = []
   * for (let i = 0; i < grades.length; i++) {
   *   reviews.push({
   *     rating: grades[i],
   *     review: reviews_at[i],
   *   })
   * }
   *
   * const results_short = scheduler.reschedule(
   *   createEmptyCard(),
   *   reviews,
   *   {
   *     skipManual: false,
   *   }
   * )
   * console.log(results_short)
   * ```
   */
  reschedule(current_card, reviews = [], options = {}) {
    const {
      recordLogHandler,
      reviewsOrderBy,
      skipManual = true,
      now = /* @__PURE__ */ new Date(),
      update_memory_state: updateMemoryState = false
    } = options;
    if (reviewsOrderBy && typeof reviewsOrderBy === "function") {
      reviews.sort(reviewsOrderBy);
    }
    if (skipManual) {
      reviews = reviews.filter((review) => review.rating !== Rating.Manual);
    }
    const rescheduleSvc = new Reschedule(this);
    const collections = rescheduleSvc.reschedule(
      options.first_card || createEmptyCard(),
      reviews
    );
    const len = collections.length;
    const cur_card = TypeConvert.card(current_card);
    const manual_item = rescheduleSvc.calculateManualRecord(
      cur_card,
      now,
      len ? collections[len - 1] : void 0,
      updateMemoryState
    );
    if (recordLogHandler && typeof recordLogHandler === "function") {
      return {
        collections: collections.map(recordLogHandler),
        reschedule_item: manual_item ? recordLogHandler(manual_item) : null
      };
    }
    return {
      collections,
      reschedule_item: manual_item
    };
  }
}
const fsrs = (params) => {
  return new FSRS(params || {});
};


//# sourceMappingURL=index.mjs.map
  return { AbstractScheduler, BasicLearningStepsStrategy, CLAMP_PARAMETERS, ConvertStepUnitToMinutes, DefaultInitSeedStrategy, FSRS, FSRS5_DEFAULT_DECAY, FSRS6_DEFAULT_DECAY, FSRSAlgorithm, FSRSVersion, GenSeedStrategyWithCardId, Grades, INIT_S_MAX, Rating, S_MAX, S_MIN, State, StrategyMode, TypeConvert, W17_W18_Ceiling, checkParameters, clamp, clipParameters, computeDecayFactor, createEmptyCard, dateDiffInDays, date_diff, date_scheduler, default_enable_fuzz, default_enable_short_term, default_learning_steps, default_maximum_interval, default_relearning_steps, default_request_retention, default_w, fixDate, fixRating, fixState, forgetting_curve, formatDate, fsrs, generatorParameters, get_fuzz_range, migrateParameters, show_diff_message };
})();

// === Module: data/words_pep.js ===
const __wordsPep = (() => {
// 人教版 PEP 小学英语 3–6 年级全 8 册清洗词库（40 单元 851 词）
// 由 tools/build_wordbooks.py 自动生成，三上/三下保留原 words_g3.js 精洗条目与 ID

const PEP_UNITS = [
  {
    "id": "g3s1-u1",
    "grade": "g3s1",
    "gradeLabel": "三年级上册",
    "unitLabel": "Unit 1",
    "title": "文具小城堡",
    "icon": "✏️",
    "themeColor": "#FF9F43",
    "bossName": "瞌睡涂鸦怪",
    "sticker": {
      "id": "st-g3s1-u1",
      "name": "文具小射手",
      "icon": "✏️",
      "desc": "收服文具城堡的彩墨小天才"
    },
    "words": [
      {
        "id": "g3s1-u1-ruler",
        "unitId": "g3s1-u1",
        "en": "ruler",
        "zh": "尺子",
        "phonetic": "/ˈruːlər/",
        "emoji": "📏",
        "syllables": [
          "ru",
          "ler"
        ],
        "tricky": "u",
        "example": "I have a ruler.",
        "exampleZh": "我有一把尺子。"
      },
      {
        "id": "g3s1-u1-pencil",
        "unitId": "g3s1-u1",
        "en": "pencil",
        "zh": "铅笔",
        "phonetic": "/ˈpensl/",
        "emoji": "✏️",
        "syllables": [
          "pen",
          "cil"
        ],
        "tricky": "ci",
        "example": "Show me your pencil.",
        "exampleZh": "给我看看你的铅笔。"
      },
      {
        "id": "g3s1-u1-eraser",
        "unitId": "g3s1-u1",
        "en": "eraser",
        "zh": "橡皮",
        "phonetic": "/ɪˈreɪsər/",
        "emoji": "🧽",
        "syllables": [
          "e",
          "ra",
          "ser"
        ],
        "tricky": "ra",
        "example": "I have an eraser.",
        "exampleZh": "我有一块橡皮。"
      },
      {
        "id": "g3s1-u1-crayon",
        "unitId": "g3s1-u1",
        "en": "crayon",
        "zh": "蜡笔",
        "phonetic": "/ˈkreɪən/",
        "emoji": "🖍️",
        "syllables": [
          "cray",
          "on"
        ],
        "tricky": "ay",
        "example": "Open your crayon box.",
        "exampleZh": "打开你的蜡笔盒。"
      },
      {
        "id": "g3s1-u1-bag",
        "unitId": "g3s1-u1",
        "en": "bag",
        "zh": "书包",
        "phonetic": "/bæɡ/",
        "emoji": "🎒",
        "syllables": [
          "b",
          "ag"
        ],
        "tricky": "a",
        "example": "Carry your bag.",
        "exampleZh": "背上你的书包。"
      },
      {
        "id": "g3s1-u1-pen",
        "unitId": "g3s1-u1",
        "en": "pen",
        "zh": "钢笔",
        "phonetic": "/pen/",
        "emoji": "🖊️",
        "syllables": [
          "p",
          "en"
        ],
        "tricky": "e",
        "example": "This is my pen.",
        "exampleZh": "这是我的钢笔。"
      },
      {
        "id": "g3s1-u1-pencil-box",
        "unitId": "g3s1-u1",
        "en": "pencil box",
        "zh": "铅笔盒",
        "phonetic": "/ˈpensl bɑːks/",
        "emoji": "🗃️",
        "syllables": [
          "pen",
          "cil",
          "box"
        ],
        "tricky": "ci",
        "example": "Open your pencil box.",
        "exampleZh": "打开你的铅笔盒。"
      },
      {
        "id": "g3s1-u1-book",
        "unitId": "g3s1-u1",
        "en": "book",
        "zh": "书",
        "phonetic": "/bʊk/",
        "emoji": "📖",
        "syllables": [
          "b",
          "ook"
        ],
        "tricky": "oo",
        "example": "Close your book.",
        "exampleZh": "合上你的书。"
      },
      {
        "id": "g3s1-u1-no",
        "unitId": "g3s1-u1",
        "en": "no",
        "zh": "不；没有",
        "phonetic": "/noʊ/",
        "emoji": "🙅",
        "syllables": [
          "n",
          "o"
        ],
        "tricky": "o",
        "example": "No, thank you.",
        "exampleZh": "不用了，谢谢你。"
      },
      {
        "id": "g3s1-u1-your",
        "unitId": "g3s1-u1",
        "en": "your",
        "zh": "你的；你们的",
        "phonetic": "/jʊr/",
        "emoji": "👉",
        "syllables": [
          "y",
          "our"
        ],
        "tricky": "ou",
        "example": "What is your name?",
        "exampleZh": "你叫什么名字？"
      },
      {
        "id": "g3s1-u1-red",
        "unitId": "g3s1-u1",
        "en": "red",
        "zh": "红色",
        "phonetic": "/red/",
        "emoji": "🟥",
        "syllables": [
          "r",
          "ed"
        ],
        "tricky": "e",
        "example": "I see red.",
        "exampleZh": "我看见红色。"
      },
      {
        "id": "g3s1-u1-green",
        "unitId": "g3s1-u1",
        "en": "green",
        "zh": "绿色",
        "phonetic": "/ɡriːn/",
        "emoji": "🟩",
        "syllables": [
          "gr",
          "een"
        ],
        "tricky": "ee",
        "example": "Show me green.",
        "exampleZh": "给我看绿色。"
      },
      {
        "id": "g3s1-u1-yellow",
        "unitId": "g3s1-u1",
        "en": "yellow",
        "zh": "黄色",
        "phonetic": "/ˈjeloʊ/",
        "emoji": "🟨",
        "syllables": [
          "yel",
          "low"
        ],
        "tricky": "ll",
        "example": "I see a yellow duck.",
        "exampleZh": "我看见一只黄色鸭子。"
      },
      {
        "id": "g3s1-u1-blue",
        "unitId": "g3s1-u1",
        "en": "blue",
        "zh": "蓝色",
        "phonetic": "/bluː/",
        "emoji": "🟦",
        "syllables": [
          "bl",
          "ue"
        ],
        "tricky": "ue",
        "example": "Colour it blue.",
        "exampleZh": "把它涂成蓝色。"
      },
      {
        "id": "g3s1-u1-black",
        "unitId": "g3s1-u1",
        "en": "black",
        "zh": "黑色",
        "phonetic": "/blæk/",
        "emoji": "⬛",
        "syllables": [
          "bl",
          "ack"
        ],
        "tricky": "ck",
        "example": "My pen is black.",
        "exampleZh": "我的钢笔是黑色的。"
      },
      {
        "id": "g3s1-u1-brown",
        "unitId": "g3s1-u1",
        "en": "brown",
        "zh": "棕色",
        "phonetic": "/braʊn/",
        "emoji": "🟫",
        "syllables": [
          "br",
          "own"
        ],
        "tricky": "ow",
        "example": "Colour the bear brown.",
        "exampleZh": "把小熊涂成棕色。"
      }
    ],
    "edition": "pep"
  },
  {
    "id": "g3s1-u2",
    "grade": "g3s1",
    "gradeLabel": "三年级上册",
    "unitLabel": "Unit 2",
    "title": "身体与校园",
    "icon": "🏫",
    "themeColor": "#54A0FF",
    "bossName": "顽皮墨水团",
    "sticker": {
      "id": "st-g3s1-u2",
      "name": "活力小达人",
      "icon": "🏫",
      "desc": "点亮身体密码的元气小射手"
    },
    "words": [
      {
        "id": "g3s1-u2-white",
        "unitId": "g3s1-u2",
        "en": "white",
        "zh": "白色",
        "phonetic": "/waɪt/",
        "emoji": "⬜",
        "syllables": [
          "wh",
          "ite"
        ],
        "tricky": "wh",
        "example": "Touch the white cloud.",
        "exampleZh": "摸摸白色的云朵。"
      },
      {
        "id": "g3s1-u2-orange",
        "unitId": "g3s1-u2",
        "en": "orange",
        "zh": "橙色",
        "phonetic": "/ˈɔrɪndʒ/",
        "emoji": "🟧",
        "syllables": [
          "or",
          "ange"
        ],
        "tricky": "ge",
        "example": "Colour the flower orange.",
        "exampleZh": "把花涂成橙色。"
      },
      {
        "id": "g3s1-u2-ok",
        "unitId": "g3s1-u2",
        "en": "OK",
        "zh": "好；行",
        "phonetic": "/ˌoʊˈkeɪ/",
        "emoji": "👌",
        "syllables": [
          "O",
          "K"
        ],
        "tricky": "K",
        "example": "OK, let's go!",
        "exampleZh": "好呀，我们走吧！"
      },
      {
        "id": "g3s1-u2-mum",
        "unitId": "g3s1-u2",
        "en": "mum",
        "zh": "妈妈",
        "phonetic": "/mʌm/",
        "emoji": "👩",
        "syllables": [
          "m",
          "um"
        ],
        "tricky": "u",
        "example": "Mum, this is Wu Binbin.",
        "exampleZh": "妈妈，这是吴斌斌。"
      },
      {
        "id": "g3s1-u2-face",
        "unitId": "g3s1-u2",
        "en": "face",
        "zh": "脸",
        "phonetic": "/feɪs/",
        "emoji": "😊",
        "syllables": [
          "f",
          "ace"
        ],
        "tricky": "ce",
        "example": "Touch your face.",
        "exampleZh": "摸摸你的脸。"
      },
      {
        "id": "g3s1-u2-ear",
        "unitId": "g3s1-u2",
        "en": "ear",
        "zh": "耳朵",
        "phonetic": "/ɪr/",
        "emoji": "👂",
        "syllables": [
          "e",
          "ar"
        ],
        "tricky": "ea",
        "example": "Touch your ear.",
        "exampleZh": "摸摸你的耳朵。"
      },
      {
        "id": "g3s1-u2-eye",
        "unitId": "g3s1-u2",
        "en": "eye",
        "zh": "眼睛",
        "phonetic": "/aɪ/",
        "emoji": "👀",
        "syllables": [
          "e",
          "ye"
        ],
        "tricky": "ye",
        "example": "Close your eyes.",
        "exampleZh": "闭上你的眼睛。"
      },
      {
        "id": "g3s1-u2-nose",
        "unitId": "g3s1-u2",
        "en": "nose",
        "zh": "鼻子",
        "phonetic": "/noʊz/",
        "emoji": "👃",
        "syllables": [
          "n",
          "ose"
        ],
        "tricky": "se",
        "example": "Touch your nose.",
        "exampleZh": "摸摸你的鼻子。"
      },
      {
        "id": "g3s1-u2-mouth",
        "unitId": "g3s1-u2",
        "en": "mouth",
        "zh": "嘴巴",
        "phonetic": "/maʊθ/",
        "emoji": "👄",
        "syllables": [
          "m",
          "outh"
        ],
        "tricky": "ou",
        "example": "Open your mouth.",
        "exampleZh": "张开你的嘴巴。"
      },
      {
        "id": "g3s1-u2-arm",
        "unitId": "g3s1-u2",
        "en": "arm",
        "zh": "手臂",
        "phonetic": "/ɑːrm/",
        "emoji": "💪",
        "syllables": [
          "ar",
          "m"
        ],
        "tricky": "ar",
        "example": "Wave your arms.",
        "exampleZh": "挥挥你的手臂。"
      },
      {
        "id": "g3s1-u2-hand",
        "unitId": "g3s1-u2",
        "en": "hand",
        "zh": "手",
        "phonetic": "/hænd/",
        "emoji": "✋",
        "syllables": [
          "h",
          "and"
        ],
        "tricky": "nd",
        "example": "Clap your hands.",
        "exampleZh": "拍拍你的手。"
      },
      {
        "id": "g3s1-u2-head",
        "unitId": "g3s1-u2",
        "en": "head",
        "zh": "头",
        "phonetic": "/hed/",
        "emoji": "🧒",
        "syllables": [
          "h",
          "ead"
        ],
        "tricky": "ea",
        "example": "Touch your head.",
        "exampleZh": "摸摸你的头。"
      },
      {
        "id": "g3s1-u2-body",
        "unitId": "g3s1-u2",
        "en": "body",
        "zh": "身体",
        "phonetic": "/ˈbɑːdi/",
        "emoji": "🧍",
        "syllables": [
          "bo",
          "dy"
        ],
        "tricky": "dy",
        "example": "Shake your body.",
        "exampleZh": "摇摇你的身体。"
      },
      {
        "id": "g3s1-u2-leg",
        "unitId": "g3s1-u2",
        "en": "leg",
        "zh": "腿",
        "phonetic": "/leɡ/",
        "emoji": "🦵",
        "syllables": [
          "l",
          "eg"
        ],
        "tricky": "e",
        "example": "Shake your legs.",
        "exampleZh": "抖抖你的腿。"
      },
      {
        "id": "g3s1-u2-foot",
        "unitId": "g3s1-u2",
        "en": "foot",
        "zh": "脚",
        "phonetic": "/fʊt/",
        "emoji": "🦶",
        "syllables": [
          "f",
          "oot"
        ],
        "tricky": "oo",
        "example": "Stamp your foot.",
        "exampleZh": "跺跺你的脚。"
      },
      {
        "id": "g3s1-u2-school",
        "unitId": "g3s1-u2",
        "en": "school",
        "zh": "学校",
        "phonetic": "/skuːl/",
        "emoji": "🏫",
        "syllables": [
          "sch",
          "ool"
        ],
        "tricky": "ch",
        "example": "Let's go to school!",
        "exampleZh": "我们去上学吧！"
      }
    ],
    "edition": "pep"
  },
  {
    "id": "g3s1-u3",
    "grade": "g3s1",
    "gradeLabel": "三年级上册",
    "unitLabel": "Unit 3",
    "title": "萌宠动物园",
    "icon": "🐼",
    "themeColor": "#2ED573",
    "bossName": "贪吃墨水熊",
    "sticker": {
      "id": "st-g3s1-u3",
      "name": "萌宠饲养员",
      "icon": "🐼",
      "desc": "和动物伙伴交朋友的彩墨小侦探"
    },
    "words": [
      {
        "id": "g3s1-u3-duck",
        "unitId": "g3s1-u3",
        "en": "duck",
        "zh": "鸭子",
        "phonetic": "/dʌk/",
        "emoji": "🦆",
        "syllables": [
          "d",
          "uck"
        ],
        "tricky": "ck",
        "example": "Look at the duck.",
        "exampleZh": "看那只鸭子。"
      },
      {
        "id": "g3s1-u3-pig",
        "unitId": "g3s1-u3",
        "en": "pig",
        "zh": "猪",
        "phonetic": "/pɪɡ/",
        "emoji": "🐷",
        "syllables": [
          "p",
          "ig"
        ],
        "tricky": "i",
        "example": "It's a fat pig.",
        "exampleZh": "它是一只胖胖的小猪。"
      },
      {
        "id": "g3s1-u3-cat",
        "unitId": "g3s1-u3",
        "en": "cat",
        "zh": "猫",
        "phonetic": "/kæt/",
        "emoji": "🐱",
        "syllables": [
          "c",
          "at"
        ],
        "tricky": "a",
        "example": "I like this cat.",
        "exampleZh": "我喜欢这只猫。"
      },
      {
        "id": "g3s1-u3-bear",
        "unitId": "g3s1-u3",
        "en": "bear",
        "zh": "熊",
        "phonetic": "/ber/",
        "emoji": "🐻",
        "syllables": [
          "b",
          "ear"
        ],
        "tricky": "ea",
        "example": "Look at the brown bear.",
        "exampleZh": "看那只棕色的熊。"
      },
      {
        "id": "g3s1-u3-dog",
        "unitId": "g3s1-u3",
        "en": "dog",
        "zh": "狗",
        "phonetic": "/dɔːɡ/",
        "emoji": "🐶",
        "syllables": [
          "d",
          "og"
        ],
        "tricky": "o",
        "example": "I have a cute dog.",
        "exampleZh": "我有一只可爱的小狗。"
      },
      {
        "id": "g3s1-u3-elephant",
        "unitId": "g3s1-u3",
        "en": "elephant",
        "zh": "大象",
        "phonetic": "/ˈelɪfənt/",
        "emoji": "🐘",
        "syllables": [
          "el",
          "e",
          "phant"
        ],
        "tricky": "ph",
        "example": "Look at the elephant!",
        "exampleZh": "快看那头大象！"
      },
      {
        "id": "g3s1-u3-monkey",
        "unitId": "g3s1-u3",
        "en": "monkey",
        "zh": "猴子",
        "phonetic": "/ˈmʌŋki/",
        "emoji": "🐒",
        "syllables": [
          "mon",
          "key"
        ],
        "tricky": "ey",
        "example": "Act like a monkey.",
        "exampleZh": "学一学小猴子。"
      },
      {
        "id": "g3s1-u3-bird",
        "unitId": "g3s1-u3",
        "en": "bird",
        "zh": "鸟",
        "phonetic": "/bɜːrd/",
        "emoji": "🐦",
        "syllables": [
          "b",
          "ird"
        ],
        "tricky": "ir",
        "example": "Act like a bird.",
        "exampleZh": "学一学小鸟飞。"
      },
      {
        "id": "g3s1-u3-tiger",
        "unitId": "g3s1-u3",
        "en": "tiger",
        "zh": "老虎",
        "phonetic": "/ˈtaɪɡər/",
        "emoji": "🐯",
        "syllables": [
          "ti",
          "ger"
        ],
        "tricky": "i",
        "example": "Act like a tiger.",
        "exampleZh": "学一学大老虎。"
      },
      {
        "id": "g3s1-u3-panda",
        "unitId": "g3s1-u3",
        "en": "panda",
        "zh": "熊猫",
        "phonetic": "/ˈpændə/",
        "emoji": "🐼",
        "syllables": [
          "pan",
          "da"
        ],
        "tricky": "an",
        "example": "The panda is black and white.",
        "exampleZh": "大熊猫是黑白相间的。"
      },
      {
        "id": "g3s1-u3-zoo",
        "unitId": "g3s1-u3",
        "en": "zoo",
        "zh": "动物园",
        "phonetic": "/zuː/",
        "emoji": "🦁",
        "syllables": [
          "z",
          "oo"
        ],
        "tricky": "oo",
        "example": "Let's go to the zoo!",
        "exampleZh": "我们一起去动物园吧！"
      },
      {
        "id": "g3s1-u3-funny",
        "unitId": "g3s1-u3",
        "en": "funny",
        "zh": "滑稽的；好笑的",
        "phonetic": "/ˈfʌni/",
        "emoji": "🤡",
        "syllables": [
          "fun",
          "ny"
        ],
        "tricky": "nn",
        "example": "It's a funny dog.",
        "exampleZh": "它是一只滑稽的小狗。"
      },
      {
        "id": "g3s1-u3-bread",
        "unitId": "g3s1-u3",
        "en": "bread",
        "zh": "面包",
        "phonetic": "/bred/",
        "emoji": "🍞",
        "syllables": [
          "br",
          "ead"
        ],
        "tricky": "ea",
        "example": "I'd like some bread.",
        "exampleZh": "我想要一些面包。"
      },
      {
        "id": "g3s1-u3-juice",
        "unitId": "g3s1-u3",
        "en": "juice",
        "zh": "果汁",
        "phonetic": "/dʒuːs/",
        "emoji": "🧃",
        "syllables": [
          "j",
          "uice"
        ],
        "tricky": "ui",
        "example": "Have some juice.",
        "exampleZh": "喝点果汁吧。"
      },
      {
        "id": "g3s1-u3-egg",
        "unitId": "g3s1-u3",
        "en": "egg",
        "zh": "鸡蛋",
        "phonetic": "/eɡ/",
        "emoji": "🥚",
        "syllables": [
          "e",
          "gg"
        ],
        "tricky": "gg",
        "example": "Have an egg, please.",
        "exampleZh": "请吃一个鸡蛋。"
      },
      {
        "id": "g3s1-u3-milk",
        "unitId": "g3s1-u3",
        "en": "milk",
        "zh": "牛奶",
        "phonetic": "/mɪlk/",
        "emoji": "🥛",
        "syllables": [
          "m",
          "ilk"
        ],
        "tricky": "lk",
        "example": "Drink some milk.",
        "exampleZh": "喝点牛奶吧。"
      }
    ],
    "edition": "pep"
  },
  {
    "id": "g3s1-u4",
    "grade": "g3s1",
    "gradeLabel": "三年级上册",
    "unitLabel": "Unit 4",
    "title": "数字美食趴",
    "icon": "🎂",
    "themeColor": "#FF6B81",
    "bossName": "迷糊算术精",
    "sticker": {
      "id": "st-g3s1-u4",
      "name": "派对小寿星",
      "icon": "🎂",
      "desc": "数清所有美食的彩墨魔法师"
    },
    "words": [
      {
        "id": "g3s1-u4-water",
        "unitId": "g3s1-u4",
        "en": "water",
        "zh": "水",
        "phonetic": "/ˈwɔːtər/",
        "emoji": "💧",
        "syllables": [
          "wa",
          "ter"
        ],
        "tricky": "wa",
        "example": "Can I have some water?",
        "exampleZh": "我可以喝点水吗？"
      },
      {
        "id": "g3s1-u4-cake",
        "unitId": "g3s1-u4",
        "en": "cake",
        "zh": "蛋糕",
        "phonetic": "/keɪk/",
        "emoji": "🍰",
        "syllables": [
          "c",
          "ake"
        ],
        "tricky": "ke",
        "example": "Eat some cake.",
        "exampleZh": "吃点蛋糕吧。"
      },
      {
        "id": "g3s1-u4-fish",
        "unitId": "g3s1-u4",
        "en": "fish",
        "zh": "鱼",
        "phonetic": "/fɪʃ/",
        "emoji": "🐟",
        "syllables": [
          "f",
          "ish"
        ],
        "tricky": "sh",
        "example": "I'd like some fish.",
        "exampleZh": "我想要些鱼肉。"
      },
      {
        "id": "g3s1-u4-rice",
        "unitId": "g3s1-u4",
        "en": "rice",
        "zh": "米饭",
        "phonetic": "/raɪs/",
        "emoji": "🍚",
        "syllables": [
          "r",
          "ice"
        ],
        "tricky": "ce",
        "example": "Eat some rice.",
        "exampleZh": "吃点米饭吧。"
      },
      {
        "id": "g3s1-u4-one",
        "unitId": "g3s1-u4",
        "en": "one",
        "zh": "一",
        "phonetic": "/wʌn/",
        "emoji": "1️⃣",
        "syllables": [
          "o",
          "ne"
        ],
        "tricky": "on",
        "example": "This one, please.",
        "exampleZh": "请给我这个。"
      },
      {
        "id": "g3s1-u4-two",
        "unitId": "g3s1-u4",
        "en": "two",
        "zh": "二",
        "phonetic": "/tuː/",
        "emoji": "2️⃣",
        "syllables": [
          "tw",
          "o"
        ],
        "tricky": "tw",
        "example": "Show me two.",
        "exampleZh": "给我比个二。"
      },
      {
        "id": "g3s1-u4-three",
        "unitId": "g3s1-u4",
        "en": "three",
        "zh": "三",
        "phonetic": "/θriː/",
        "emoji": "3️⃣",
        "syllables": [
          "thr",
          "ee"
        ],
        "tricky": "th",
        "example": "I see three gifts.",
        "exampleZh": "我看见三份礼物。"
      },
      {
        "id": "g3s1-u4-four",
        "unitId": "g3s1-u4",
        "en": "four",
        "zh": "四",
        "phonetic": "/fɔːr/",
        "emoji": "4️⃣",
        "syllables": [
          "f",
          "our"
        ],
        "tricky": "ou",
        "example": "I have four crayons.",
        "exampleZh": "我有四支蜡笔。"
      },
      {
        "id": "g3s1-u4-five",
        "unitId": "g3s1-u4",
        "en": "five",
        "zh": "五",
        "phonetic": "/faɪv/",
        "emoji": "5️⃣",
        "syllables": [
          "f",
          "ive"
        ],
        "tricky": "ve",
        "example": "Give me five!",
        "exampleZh": "和我击个掌！"
      },
      {
        "id": "g3s1-u4-six",
        "unitId": "g3s1-u4",
        "en": "six",
        "zh": "六",
        "phonetic": "/sɪks/",
        "emoji": "6️⃣",
        "syllables": [
          "s",
          "ix"
        ],
        "tricky": "x",
        "example": "I am six years old.",
        "exampleZh": "我六岁了。"
      },
      {
        "id": "g3s1-u4-seven",
        "unitId": "g3s1-u4",
        "en": "seven",
        "zh": "七",
        "phonetic": "/ˈsevn/",
        "emoji": "7️⃣",
        "syllables": [
          "sev",
          "en"
        ],
        "tricky": "v",
        "example": "I see seven stars.",
        "exampleZh": "我看见七颗星星。"
      },
      {
        "id": "g3s1-u4-eight",
        "unitId": "g3s1-u4",
        "en": "eight",
        "zh": "八",
        "phonetic": "/eɪt/",
        "emoji": "8️⃣",
        "syllables": [
          "eigh",
          "t"
        ],
        "tricky": "gh",
        "example": "Eight candles on the cake.",
        "exampleZh": "蛋糕上有八根蜡烛。"
      },
      {
        "id": "g3s1-u4-nine",
        "unitId": "g3s1-u4",
        "en": "nine",
        "zh": "九",
        "phonetic": "/naɪn/",
        "emoji": "9️⃣",
        "syllables": [
          "n",
          "ine"
        ],
        "tricky": "in",
        "example": "I'm nine years old.",
        "exampleZh": "我九岁了。"
      },
      {
        "id": "g3s1-u4-ten",
        "unitId": "g3s1-u4",
        "en": "ten",
        "zh": "十",
        "phonetic": "/ten/",
        "emoji": "🔟",
        "syllables": [
          "t",
          "en"
        ],
        "tricky": "e",
        "example": "Count from one to ten.",
        "exampleZh": "从一数到十。"
      },
      {
        "id": "g3s1-u4-brother",
        "unitId": "g3s1-u4",
        "en": "brother",
        "zh": "哥哥；弟弟",
        "phonetic": "/ˈbrʌðər/",
        "emoji": "👦",
        "syllables": [
          "bro",
          "ther"
        ],
        "tricky": "th",
        "example": "This is my brother.",
        "exampleZh": "这是我的哥哥。"
      },
      {
        "id": "g3s1-u4-plate",
        "unitId": "g3s1-u4",
        "en": "plate",
        "zh": "盘子",
        "phonetic": "/pleɪt/",
        "emoji": "🍽️",
        "syllables": [
          "pl",
          "ate"
        ],
        "tricky": "pl",
        "example": "How many plates?",
        "exampleZh": "有多少个盘子？"
      }
    ],
    "edition": "pep"
  },
  {
    "id": "g3s2-u1",
    "grade": "g3s2",
    "gradeLabel": "三年级下册",
    "unitLabel": "Unit 1",
    "title": "环球新朋友",
    "icon": "🌍",
    "themeColor": "#1E90FF",
    "bossName": "迷路地球仪",
    "sticker": {
      "id": "st-g3s2-u1",
      "name": "环球小使者",
      "icon": "🌍",
      "desc": "认识世界各地伙伴的彩墨旅行家"
    },
    "words": [
      {
        "id": "g3s2-u1-uk",
        "unitId": "g3s2-u1",
        "en": "UK",
        "zh": "英国",
        "phonetic": "/ˌjuː ˈkeɪ/",
        "emoji": "🇬🇧",
        "syllables": [
          "U",
          "K"
        ],
        "tricky": "K",
        "example": "I'm from the UK.",
        "exampleZh": "我来自英国。"
      },
      {
        "id": "g3s2-u1-canada",
        "unitId": "g3s2-u1",
        "en": "Canada",
        "zh": "加拿大",
        "phonetic": "/ˈkænədə/",
        "emoji": "🇨🇦",
        "syllables": [
          "Ca",
          "na",
          "da"
        ],
        "tricky": "Ca",
        "example": "She's from Canada.",
        "exampleZh": "她来自加拿大。"
      },
      {
        "id": "g3s2-u1-usa",
        "unitId": "g3s2-u1",
        "en": "USA",
        "zh": "美国",
        "phonetic": "/ˌjuː es ˈeɪ/",
        "emoji": "🇺🇸",
        "syllables": [
          "U",
          "S",
          "A"
        ],
        "tricky": "SA",
        "example": "He's from the USA.",
        "exampleZh": "他来自美国。"
      },
      {
        "id": "g3s2-u1-china",
        "unitId": "g3s2-u1",
        "en": "China",
        "zh": "中国",
        "phonetic": "/ˈtʃaɪnə/",
        "emoji": "🇨🇳",
        "syllables": [
          "Chi",
          "na"
        ],
        "tricky": "Ch",
        "example": "I love China!",
        "exampleZh": "我爱中国！"
      },
      {
        "id": "g3s2-u1-she",
        "unitId": "g3s2-u1",
        "en": "she",
        "zh": "她",
        "phonetic": "/ʃiː/",
        "emoji": "👧",
        "syllables": [
          "sh",
          "e"
        ],
        "tricky": "sh",
        "example": "She is a new student.",
        "exampleZh": "她是一位新同学。"
      },
      {
        "id": "g3s2-u1-student",
        "unitId": "g3s2-u1",
        "en": "student",
        "zh": "学生",
        "phonetic": "/ˈstuːdnt/",
        "emoji": "🎒",
        "syllables": [
          "stu",
          "dent"
        ],
        "tricky": "st",
        "example": "I am a student.",
        "exampleZh": "我是一名学生。"
      },
      {
        "id": "g3s2-u1-pupil",
        "unitId": "g3s2-u1",
        "en": "pupil",
        "zh": "小学生",
        "phonetic": "/ˈpjuːpl/",
        "emoji": "🧢",
        "syllables": [
          "pu",
          "pil"
        ],
        "tricky": "pu",
        "example": "He is a pupil.",
        "exampleZh": "他是一名小学生。"
      },
      {
        "id": "g3s2-u1-he",
        "unitId": "g3s2-u1",
        "en": "he",
        "zh": "他",
        "phonetic": "/hiː/",
        "emoji": "🧑",
        "syllables": [
          "h",
          "e"
        ],
        "tricky": "h",
        "example": "He is my friend.",
        "exampleZh": "他是我的朋友。"
      },
      {
        "id": "g3s2-u1-teacher",
        "unitId": "g3s2-u1",
        "en": "teacher",
        "zh": "教师",
        "phonetic": "/ˈtiːtʃər/",
        "emoji": "👩‍🏫",
        "syllables": [
          "tea",
          "cher"
        ],
        "tricky": "ch",
        "example": "Miss White is our teacher.",
        "exampleZh": "怀特老师是我们的教师。"
      },
      {
        "id": "g3s2-u1-boy",
        "unitId": "g3s2-u1",
        "en": "boy",
        "zh": "男孩",
        "phonetic": "/bɔɪ/",
        "emoji": "👦",
        "syllables": [
          "b",
          "oy"
        ],
        "tricky": "oy",
        "example": "He is a clever boy.",
        "exampleZh": "他是一个聪明的男孩。"
      },
      {
        "id": "g3s2-u1-and",
        "unitId": "g3s2-u1",
        "en": "and",
        "zh": "和；与",
        "phonetic": "/ænd/",
        "emoji": "🤝",
        "syllables": [
          "a",
          "nd"
        ],
        "tricky": "nd",
        "example": "Boys and girls, welcome!",
        "exampleZh": "同学们，欢迎你们！"
      },
      {
        "id": "g3s2-u1-girl",
        "unitId": "g3s2-u1",
        "en": "girl",
        "zh": "女孩",
        "phonetic": "/ɡɜːrl/",
        "emoji": "👧",
        "syllables": [
          "g",
          "irl"
        ],
        "tricky": "ir",
        "example": "She is a lovely girl.",
        "exampleZh": "她是一个可爱的女孩。"
      },
      {
        "id": "g3s2-u1-new",
        "unitId": "g3s2-u1",
        "en": "new",
        "zh": "新的",
        "phonetic": "/nuː/",
        "emoji": "✨",
        "syllables": [
          "n",
          "ew"
        ],
        "tricky": "ew",
        "example": "We have two new friends.",
        "exampleZh": "我们有两位新朋友。"
      },
      {
        "id": "g3s2-u1-friend",
        "unitId": "g3s2-u1",
        "en": "friend",
        "zh": "朋友",
        "phonetic": "/frend/",
        "emoji": "🧑‍🤝‍🧑",
        "syllables": [
          "fr",
          "iend"
        ],
        "tricky": "ie",
        "example": "You are my good friend.",
        "exampleZh": "你是我的好朋友。"
      },
      {
        "id": "g3s2-u1-today",
        "unitId": "g3s2-u1",
        "en": "today",
        "zh": "今天",
        "phonetic": "/təˈdeɪ/",
        "emoji": "📅",
        "syllables": [
          "to",
          "day"
        ],
        "tricky": "ay",
        "example": "We are happy today!",
        "exampleZh": "我们今天很开心！"
      },
      {
        "id": "g3s2-u1-father",
        "unitId": "g3s2-u1",
        "en": "father",
        "zh": "爸爸；父亲",
        "phonetic": "/ˈfɑːðər/",
        "emoji": "👨",
        "syllables": [
          "fa",
          "ther"
        ],
        "tricky": "th",
        "example": "Who's that man? He's my father.",
        "exampleZh": "那位男士是谁？他是我爸爸。"
      },
      {
        "id": "g3s2-u1-dad",
        "unitId": "g3s2-u1",
        "en": "dad",
        "zh": "爸爸",
        "phonetic": "/dæd/",
        "emoji": "🧔",
        "syllables": [
          "d",
          "ad"
        ],
        "tricky": "a",
        "example": "Dad, this is my friend.",
        "exampleZh": "爸爸，这是我的朋友。"
      },
      {
        "id": "g3s2-u1-man",
        "unitId": "g3s2-u1",
        "en": "man",
        "zh": "男人",
        "phonetic": "/mæn/",
        "emoji": "🧍‍♂️",
        "syllables": [
          "m",
          "an"
        ],
        "tricky": "a",
        "example": "That tall man is my uncle.",
        "exampleZh": "那个高个子男人是我叔叔。"
      }
    ],
    "edition": "pep"
  },
  {
    "id": "g3s2-u2",
    "grade": "g3s2",
    "gradeLabel": "三年级下册",
    "unitLabel": "Unit 2",
    "title": "幸福大家庭",
    "icon": "🏡",
    "themeColor": "#FFA502",
    "bossName": "变身泡泡怪",
    "sticker": {
      "id": "st-g3s2-u2",
      "name": "暖心小棉袄",
      "icon": "🏡",
      "desc": "守护温暖大家庭的彩墨小天使"
    },
    "words": [
      {
        "id": "g3s2-u2-woman",
        "unitId": "g3s2-u2",
        "en": "woman",
        "zh": "女人",
        "phonetic": "/ˈwʊmən/",
        "emoji": "🧍‍♀️",
        "syllables": [
          "wo",
          "man"
        ],
        "tricky": "wo",
        "example": "Who's that woman?",
        "exampleZh": "那位女士是谁？"
      },
      {
        "id": "g3s2-u2-mother",
        "unitId": "g3s2-u2",
        "en": "mother",
        "zh": "妈妈；母亲",
        "phonetic": "/ˈmʌðər/",
        "emoji": "👩‍👧",
        "syllables": [
          "mo",
          "ther"
        ],
        "tricky": "th",
        "example": "She is my mother.",
        "exampleZh": "她是我的妈妈。"
      },
      {
        "id": "g3s2-u2-sister",
        "unitId": "g3s2-u2",
        "en": "sister",
        "zh": "姐姐；妹妹",
        "phonetic": "/ˈsɪstər/",
        "emoji": "👧",
        "syllables": [
          "sis",
          "ter"
        ],
        "tricky": "st",
        "example": "Is she your sister?",
        "exampleZh": "她是你的姐姐吗？"
      },
      {
        "id": "g3s2-u2-brother",
        "unitId": "g3s2-u2",
        "en": "brother",
        "zh": "哥哥；弟弟",
        "phonetic": "/ˈbrʌðər/",
        "emoji": "👦",
        "syllables": [
          "bro",
          "ther"
        ],
        "tricky": "br",
        "example": "He is my little brother.",
        "exampleZh": "他是我的小弟弟。"
      },
      {
        "id": "g3s2-u2-grandmother",
        "unitId": "g3s2-u2",
        "en": "grandmother",
        "zh": "奶奶；外婆",
        "phonetic": "/ˈɡrænmʌðər/",
        "emoji": "👵",
        "syllables": [
          "grand",
          "mo",
          "ther"
        ],
        "tricky": "nd",
        "example": "My grandmother loves me.",
        "exampleZh": "我的奶奶很疼爱我。"
      },
      {
        "id": "g3s2-u2-grandma",
        "unitId": "g3s2-u2",
        "en": "grandma",
        "zh": "奶奶；姥姥",
        "phonetic": "/ˈɡrænmɑː/",
        "emoji": "🧶",
        "syllables": [
          "grand",
          "ma"
        ],
        "tricky": "dm",
        "example": "Grandma makes yummy cakes.",
        "exampleZh": "奶奶做的蛋糕真好吃。"
      },
      {
        "id": "g3s2-u2-grandfather",
        "unitId": "g3s2-u2",
        "en": "grandfather",
        "zh": "爷爷；外公",
        "phonetic": "/ˈɡrænfɑːðər/",
        "emoji": "👴",
        "syllables": [
          "grand",
          "fa",
          "ther"
        ],
        "tricky": "df",
        "example": "My grandfather likes reading.",
        "exampleZh": "我爷爷喜欢看书。"
      },
      {
        "id": "g3s2-u2-grandpa",
        "unitId": "g3s2-u2",
        "en": "grandpa",
        "zh": "爷爷；姥爷",
        "phonetic": "/ˈɡrænpɑː/",
        "emoji": "👓",
        "syllables": [
          "grand",
          "pa"
        ],
        "tricky": "dp",
        "example": "Grandpa is tall and kind.",
        "exampleZh": "爷爷又高又和蔼。"
      },
      {
        "id": "g3s2-u2-family",
        "unitId": "g3s2-u2",
        "en": "family",
        "zh": "家庭",
        "phonetic": "/ˈfæməli/",
        "emoji": "👨‍👩‍👧‍👦",
        "syllables": [
          "fa",
          "mi",
          "ly"
        ],
        "tricky": "ly",
        "example": "I love my family!",
        "exampleZh": "我爱我的家人！"
      },
      {
        "id": "g3s2-u2-thin",
        "unitId": "g3s2-u2",
        "en": "thin",
        "zh": "瘦的",
        "phonetic": "/θɪn/",
        "emoji": "🥢",
        "syllables": [
          "th",
          "in"
        ],
        "tricky": "th",
        "example": "The monkey is thin.",
        "exampleZh": "那只猴子瘦瘦的。"
      },
      {
        "id": "g3s2-u2-fat",
        "unitId": "g3s2-u2",
        "en": "fat",
        "zh": "胖的",
        "phonetic": "/fæt/",
        "emoji": "🦭",
        "syllables": [
          "f",
          "at"
        ],
        "tricky": "a",
        "example": "Look at the fat cat.",
        "exampleZh": "看那只胖胖的猫。"
      },
      {
        "id": "g3s2-u2-tall",
        "unitId": "g3s2-u2",
        "en": "tall",
        "zh": "高的",
        "phonetic": "/tɔːl/",
        "emoji": "🌲",
        "syllables": [
          "t",
          "all"
        ],
        "tricky": "ll",
        "example": "The giraffe is so tall!",
        "exampleZh": "长颈鹿真是太高了！"
      },
      {
        "id": "g3s2-u2-short",
        "unitId": "g3s2-u2",
        "en": "short",
        "zh": "矮的；短的",
        "phonetic": "/ʃɔːrt/",
        "emoji": "🍄",
        "syllables": [
          "sh",
          "ort"
        ],
        "tricky": "sh",
        "example": "It has a short tail.",
        "exampleZh": "它有一条短短的尾巴。"
      },
      {
        "id": "g3s2-u2-long",
        "unitId": "g3s2-u2",
        "en": "long",
        "zh": "长的",
        "phonetic": "/lɔːŋ/",
        "emoji": "🐍",
        "syllables": [
          "l",
          "ong"
        ],
        "tricky": "ng",
        "example": "It has a long nose.",
        "exampleZh": "它有一个长长的鼻子。"
      },
      {
        "id": "g3s2-u2-small",
        "unitId": "g3s2-u2",
        "en": "small",
        "zh": "小的",
        "phonetic": "/smɔːl/",
        "emoji": "🐭",
        "syllables": [
          "sm",
          "all"
        ],
        "tricky": "sm",
        "example": "It has small eyes.",
        "exampleZh": "它有一双小眼睛。"
      },
      {
        "id": "g3s2-u2-big",
        "unitId": "g3s2-u2",
        "en": "big",
        "zh": "大的",
        "phonetic": "/bɪɡ/",
        "emoji": "🐳",
        "syllables": [
          "b",
          "ig"
        ],
        "tricky": "i",
        "example": "It has a big body.",
        "exampleZh": "它有一个大大的身体。"
      },
      {
        "id": "g3s2-u2-giraffe",
        "unitId": "g3s2-u2",
        "en": "giraffe",
        "zh": "长颈鹿",
        "phonetic": "/dʒəˈræf/",
        "emoji": "🦒",
        "syllables": [
          "gi",
          "raffe"
        ],
        "tricky": "gi",
        "example": "Look at that giraffe!",
        "exampleZh": "看那只长颈鹿！"
      },
      {
        "id": "g3s2-u2-so",
        "unitId": "g3s2-u2",
        "en": "so",
        "zh": "这么；那么",
        "phonetic": "/soʊ/",
        "emoji": "😲",
        "syllables": [
          "s",
          "o"
        ],
        "tricky": "o",
        "example": "You are so tall!",
        "exampleZh": "你真高呀！"
      }
    ],
    "edition": "pep"
  },
  {
    "id": "g3s2-u3",
    "grade": "g3s2",
    "gradeLabel": "三年级下册",
    "unitLabel": "Unit 3",
    "title": "玩具藏宝屋",
    "icon": "🧸",
    "themeColor": "#A55EEA",
    "bossName": "捣蛋积木怪",
    "sticker": {
      "id": "st-g3s2-u3",
      "name": "寻宝小队长",
      "icon": "🧸",
      "desc": "找到每一件玩具的彩墨小雷达"
    },
    "words": [
      {
        "id": "g3s2-u3-children",
        "unitId": "g3s2-u3",
        "en": "children",
        "zh": "孩子们",
        "phonetic": "/ˈtʃɪldrən/",
        "emoji": "👧👦",
        "syllables": [
          "chil",
          "dren"
        ],
        "tricky": "ch",
        "example": "Come here, children!",
        "exampleZh": "孩子们，到这里来！"
      },
      {
        "id": "g3s2-u3-tail",
        "unitId": "g3s2-u3",
        "en": "tail",
        "zh": "尾巴",
        "phonetic": "/teɪl/",
        "emoji": "🦊",
        "syllables": [
          "t",
          "ail"
        ],
        "tricky": "ai",
        "example": "The fox has a big tail.",
        "exampleZh": "狐狸有一条大尾巴。"
      },
      {
        "id": "g3s2-u3-on",
        "unitId": "g3s2-u3",
        "en": "on",
        "zh": "在……上面",
        "phonetic": "/ɑːn/",
        "emoji": "⬆️",
        "syllables": [
          "o",
          "n"
        ],
        "tricky": "o",
        "example": "The book is on the desk.",
        "exampleZh": "书在书桌上面。"
      },
      {
        "id": "g3s2-u3-in",
        "unitId": "g3s2-u3",
        "en": "in",
        "zh": "在……里面",
        "phonetic": "/ɪn/",
        "emoji": "📥",
        "syllables": [
          "i",
          "n"
        ],
        "tricky": "i",
        "example": "It's in your bag.",
        "exampleZh": "它在你的书包里面。"
      },
      {
        "id": "g3s2-u3-under",
        "unitId": "g3s2-u3",
        "en": "under",
        "zh": "在……下面",
        "phonetic": "/ˈʌndər/",
        "emoji": "⬇️",
        "syllables": [
          "un",
          "der"
        ],
        "tricky": "un",
        "example": "Look under the chair.",
        "exampleZh": "看看椅子下面。"
      },
      {
        "id": "g3s2-u3-chair",
        "unitId": "g3s2-u3",
        "en": "chair",
        "zh": "椅子",
        "phonetic": "/tʃer/",
        "emoji": "🪑",
        "syllables": [
          "ch",
          "air"
        ],
        "tricky": "ch",
        "example": "Put your bag on the chair.",
        "exampleZh": "把书包放在椅子上。"
      },
      {
        "id": "g3s2-u3-desk",
        "unitId": "g3s2-u3",
        "en": "desk",
        "zh": "书桌",
        "phonetic": "/desk/",
        "emoji": "🪵",
        "syllables": [
          "d",
          "esk"
        ],
        "tricky": "sk",
        "example": "My ruler is on the desk.",
        "exampleZh": "我的尺子在书桌上。"
      },
      {
        "id": "g3s2-u3-cap",
        "unitId": "g3s2-u3",
        "en": "cap",
        "zh": "鸭舌帽",
        "phonetic": "/kæp/",
        "emoji": "🧢",
        "syllables": [
          "c",
          "ap"
        ],
        "tricky": "a",
        "example": "Put on a cap.",
        "exampleZh": "戴上一顶帽子。"
      },
      {
        "id": "g3s2-u3-ball",
        "unitId": "g3s2-u3",
        "en": "ball",
        "zh": "球",
        "phonetic": "/bɔːl/",
        "emoji": "⚽",
        "syllables": [
          "b",
          "all"
        ],
        "tricky": "ll",
        "example": "Bounce a ball.",
        "exampleZh": "拍一拍球。"
      },
      {
        "id": "g3s2-u3-car",
        "unitId": "g3s2-u3",
        "en": "car",
        "zh": "小汽车",
        "phonetic": "/kɑːr/",
        "emoji": "🚗",
        "syllables": [
          "c",
          "ar"
        ],
        "tricky": "ar",
        "example": "Drive a toy car.",
        "exampleZh": "开一开玩具小汽车。"
      },
      {
        "id": "g3s2-u3-boat",
        "unitId": "g3s2-u3",
        "en": "boat",
        "zh": "小船",
        "phonetic": "/boʊt/",
        "emoji": "⛵",
        "syllables": [
          "b",
          "oat"
        ],
        "tricky": "oa",
        "example": "Row a boat.",
        "exampleZh": "划一划小船。"
      },
      {
        "id": "g3s2-u3-map",
        "unitId": "g3s2-u3",
        "en": "map",
        "zh": "地图",
        "phonetic": "/mæp/",
        "emoji": "🗺️",
        "syllables": [
          "m",
          "ap"
        ],
        "tricky": "a",
        "example": "Read a map.",
        "exampleZh": "看一看地图。"
      },
      {
        "id": "g3s2-u3-toy",
        "unitId": "g3s2-u3",
        "en": "toy",
        "zh": "玩具",
        "phonetic": "/tɔɪ/",
        "emoji": "🧸",
        "syllables": [
          "t",
          "oy"
        ],
        "tricky": "oy",
        "example": "I have a new toy.",
        "exampleZh": "我有一个新玩具。"
      },
      {
        "id": "g3s2-u3-box",
        "unitId": "g3s2-u3",
        "en": "box",
        "zh": "盒子；箱子",
        "phonetic": "/bɑːks/",
        "emoji": "📦",
        "syllables": [
          "b",
          "ox"
        ],
        "tricky": "x",
        "example": "It's in the toy box.",
        "exampleZh": "它在玩具盒里。"
      },
      {
        "id": "g3s2-u3-pear",
        "unitId": "g3s2-u3",
        "en": "pear",
        "zh": "梨",
        "phonetic": "/per/",
        "emoji": "🍐",
        "syllables": [
          "p",
          "ear"
        ],
        "tricky": "ea",
        "example": "Do you like pears?",
        "exampleZh": "你喜欢吃梨吗？"
      },
      {
        "id": "g3s2-u3-apple",
        "unitId": "g3s2-u3",
        "en": "apple",
        "zh": "苹果",
        "phonetic": "/ˈæpl/",
        "emoji": "🍎",
        "syllables": [
          "ap",
          "ple"
        ],
        "tricky": "pp",
        "example": "An apple a day!",
        "exampleZh": "每天一个苹果！"
      },
      {
        "id": "g3s2-u3-orange",
        "unitId": "g3s2-u3",
        "en": "orange",
        "zh": "橙子",
        "phonetic": "/ˈɔrɪndʒ/",
        "emoji": "🍊",
        "syllables": [
          "or",
          "ange"
        ],
        "tricky": "ge",
        "example": "I'd like an orange.",
        "exampleZh": "我想要一个橙子。"
      },
      {
        "id": "g3s2-u3-banana",
        "unitId": "g3s2-u3",
        "en": "banana",
        "zh": "香蕉",
        "phonetic": "/bəˈnænə/",
        "emoji": "🍌",
        "syllables": [
          "ba",
          "na",
          "na"
        ],
        "tricky": "na",
        "example": "Have a sweet banana.",
        "exampleZh": "吃一根甜甜的香蕉吧。"
      }
    ],
    "edition": "pep"
  },
  {
    "id": "g3s2-u4",
    "grade": "g3s2",
    "gradeLabel": "三年级下册",
    "unitLabel": "Unit 4",
    "title": "果园数星星",
    "icon": "🍓",
    "themeColor": "#FF4757",
    "bossName": "酸甜果冻怪",
    "sticker": {
      "id": "st-g3s2-u4",
      "name": "丰收小能手",
      "icon": "🍓",
      "desc": "采满甜甜果篮的彩墨神射手"
    },
    "words": [
      {
        "id": "g3s2-u4-watermelon",
        "unitId": "g3s2-u4",
        "en": "watermelon",
        "zh": "西瓜",
        "phonetic": "/ˈwɔːtərmelən/",
        "emoji": "🍉",
        "syllables": [
          "wa",
          "ter",
          "me",
          "lon"
        ],
        "tricky": "wa",
        "example": "Let's buy a watermelon.",
        "exampleZh": "我们买一个大西瓜吧。"
      },
      {
        "id": "g3s2-u4-strawberry",
        "unitId": "g3s2-u4",
        "en": "strawberry",
        "zh": "草莓",
        "phonetic": "/ˈstrɔːberi/",
        "emoji": "🍓",
        "syllables": [
          "straw",
          "ber",
          "ry"
        ],
        "tricky": "aw",
        "example": "Do you like strawberries?",
        "exampleZh": "你喜欢吃草莓吗？"
      },
      {
        "id": "g3s2-u4-grape",
        "unitId": "g3s2-u4",
        "en": "grape",
        "zh": "葡萄",
        "phonetic": "/ɡreɪp/",
        "emoji": "🍇",
        "syllables": [
          "gr",
          "ape"
        ],
        "tricky": "gr",
        "example": "I like sweet grapes.",
        "exampleZh": "我喜欢吃甜葡萄。"
      },
      {
        "id": "g3s2-u4-buy",
        "unitId": "g3s2-u4",
        "en": "buy",
        "zh": "买",
        "phonetic": "/baɪ/",
        "emoji": "🛒",
        "syllables": [
          "b",
          "uy"
        ],
        "tricky": "uy",
        "example": "Let's buy some fruit.",
        "exampleZh": "我们买点水果吧。"
      },
      {
        "id": "g3s2-u4-fruit",
        "unitId": "g3s2-u4",
        "en": "fruit",
        "zh": "水果",
        "phonetic": "/fruːt/",
        "emoji": "🧺",
        "syllables": [
          "fr",
          "uit"
        ],
        "tricky": "ui",
        "example": "Have some fresh fruit.",
        "exampleZh": "吃些新鲜水果吧。"
      },
      {
        "id": "g3s2-u4-eleven",
        "unitId": "g3s2-u4",
        "en": "eleven",
        "zh": "十一",
        "phonetic": "/ɪˈlevn/",
        "emoji": "🕯️",
        "syllables": [
          "e",
          "lev",
          "en"
        ],
        "tricky": "v",
        "example": "I see eleven birds.",
        "exampleZh": "我看见十一只小鸟。"
      },
      {
        "id": "g3s2-u4-twelve",
        "unitId": "g3s2-u4",
        "en": "twelve",
        "zh": "十二",
        "phonetic": "/twelv/",
        "emoji": "🕛",
        "syllables": [
          "tw",
          "elve"
        ],
        "tricky": "ve",
        "example": "There are twelve apples.",
        "exampleZh": "这里有十二个苹果。"
      },
      {
        "id": "g3s2-u4-thirteen",
        "unitId": "g3s2-u4",
        "en": "thirteen",
        "zh": "十三",
        "phonetic": "/ˌθɜːrˈtiːn/",
        "emoji": "🍀",
        "syllables": [
          "thir",
          "teen"
        ],
        "tricky": "th",
        "example": "I have thirteen pencils.",
        "exampleZh": "我有十三支铅笔。"
      },
      {
        "id": "g3s2-u4-fourteen",
        "unitId": "g3s2-u4",
        "en": "fourteen",
        "zh": "十四",
        "phonetic": "/ˌfɔːrˈtiːn/",
        "emoji": "🎈",
        "syllables": [
          "four",
          "teen"
        ],
        "tricky": "ou",
        "example": "We have fourteen balloons.",
        "exampleZh": "我们有十四个气球。"
      },
      {
        "id": "g3s2-u4-fifteen",
        "unitId": "g3s2-u4",
        "en": "fifteen",
        "zh": "十五",
        "phonetic": "/ˌfɪfˈtiːn/",
        "emoji": "🌕",
        "syllables": [
          "fif",
          "teen"
        ],
        "tricky": "ee",
        "example": "Count to fifteen.",
        "exampleZh": "数到十五。"
      },
      {
        "id": "g3s2-u4-sixteen",
        "unitId": "g3s2-u4",
        "en": "sixteen",
        "zh": "十六",
        "phonetic": "/ˌsɪksˈtiːn/",
        "emoji": "🍬",
        "syllables": [
          "six",
          "teen"
        ],
        "tricky": "x",
        "example": "Sixteen candies in the jar.",
        "exampleZh": "罐子里有十六颗糖。"
      },
      {
        "id": "g3s2-u4-seventeen",
        "unitId": "g3s2-u4",
        "en": "seventeen",
        "zh": "十七",
        "phonetic": "/ˌsevnˈtiːn/",
        "emoji": "🌟",
        "syllables": [
          "se",
          "ven",
          "teen"
        ],
        "tricky": "ev",
        "example": "Seventeen stars shine bright.",
        "exampleZh": "十七颗星星闪闪发光。"
      },
      {
        "id": "g3s2-u4-eighteen",
        "unitId": "g3s2-u4",
        "en": "eighteen",
        "zh": "十八",
        "phonetic": "/ˌeɪˈtiːn/",
        "emoji": "🖍️",
        "syllables": [
          "eigh",
          "teen"
        ],
        "tricky": "gh",
        "example": "You have eighteen crayons.",
        "exampleZh": "你有十八支蜡笔。"
      },
      {
        "id": "g3s2-u4-nineteen",
        "unitId": "g3s2-u4",
        "en": "nineteen",
        "zh": "十九",
        "phonetic": "/ˌnaɪnˈtiːn/",
        "emoji": "🦋",
        "syllables": [
          "nine",
          "teen"
        ],
        "tricky": "ne",
        "example": "Nineteen butterflies fly.",
        "exampleZh": "十九只蝴蝶在飞舞。"
      },
      {
        "id": "g3s2-u4-twenty",
        "unitId": "g3s2-u4",
        "en": "twenty",
        "zh": "二十",
        "phonetic": "/ˈtwenti/",
        "emoji": "🏅",
        "syllables": [
          "twen",
          "ty"
        ],
        "tricky": "tw",
        "example": "We have twenty cars!",
        "exampleZh": "我们有二十辆小汽车！"
      },
      {
        "id": "g3s2-u4-kite",
        "unitId": "g3s2-u4",
        "en": "kite",
        "zh": "风筝",
        "phonetic": "/kaɪt/",
        "emoji": "🪁",
        "syllables": [
          "k",
          "ite"
        ],
        "tricky": "te",
        "example": "Look at the kites!",
        "exampleZh": "看天上的风筝！"
      },
      {
        "id": "g3s2-u4-beautiful",
        "unitId": "g3s2-u4",
        "en": "beautiful",
        "zh": "美丽的",
        "phonetic": "/ˈbjuːtɪfl/",
        "emoji": "🌈",
        "syllables": [
          "beau",
          "ti",
          "ful"
        ],
        "tricky": "ea",
        "example": "Oh, it's so beautiful!",
        "exampleZh": "哇，它好美呀！"
      }
    ],
    "edition": "pep"
  },
  {
    "id": "g4s1-u1",
    "edition": "pep",
    "grade": "g4s1",
    "gradeLabel": "四年级上册",
    "unitLabel": "Unit 1",
    "title": "教室新天地",
    "icon": "🏫",
    "themeColor": "#FF9F43",
    "bossSkin": "boss_dino",
    "bossName": "积木暴龙霸王",
    "sticker": {
      "id": "st-g4s1-u1",
      "name": "教室守护徽章",
      "icon": "🏫",
      "desc": "攻克 四年级上册 Unit 1《教室新天地》解锁"
    },
    "words": [
      {
        "id": "g4s1-u1-classroom",
        "unitId": "g4s1-u1",
        "en": "classroom",
        "zh": "教室",
        "phonetic": "/ˈklæsruːm/",
        "emoji": "🏫",
        "syllables": [
          "cla",
          "ssr",
          "oom"
        ],
        "tricky": "a"
      },
      {
        "id": "g4s1-u1-window",
        "unitId": "g4s1-u1",
        "en": "window",
        "zh": "窗；窗口",
        "phonetic": "/ˈwɪndoʊ/",
        "emoji": "🏫",
        "syllables": [
          "wind",
          "ow"
        ],
        "tricky": "i"
      },
      {
        "id": "g4s1-u1-blackboard",
        "unitId": "g4s1-u1",
        "en": "blackboard",
        "zh": "黑板",
        "phonetic": "/ˈblækbɔːrd/",
        "emoji": "🏫",
        "syllables": [
          "bla",
          "ckb",
          "oard"
        ],
        "tricky": "a"
      },
      {
        "id": "g4s1-u1-light",
        "unitId": "g4s1-u1",
        "en": "light",
        "zh": "灯；光；轻的",
        "phonetic": "/laɪt/",
        "emoji": "🏫",
        "syllables": [
          "lig",
          "ht"
        ],
        "tricky": "igh"
      },
      {
        "id": "g4s1-u1-picture",
        "unitId": "g4s1-u1",
        "en": "picture",
        "zh": "照片；图画",
        "phonetic": "/ˈpɪktʃər/",
        "emoji": "🎬",
        "syllables": [
          "pict",
          "u",
          "re"
        ],
        "tricky": "i"
      },
      {
        "id": "g4s1-u1-door",
        "unitId": "g4s1-u1",
        "en": "door",
        "zh": "门；家",
        "phonetic": "/dɔːr/",
        "emoji": "🏫",
        "syllables": [
          "do",
          "or"
        ],
        "tricky": "oor"
      },
      {
        "id": "g4s1-u1-teacher-s-desk",
        "unitId": "g4s1-u1",
        "en": "teacher's desk",
        "zh": "讲台",
        "phonetic": "",
        "emoji": "🏫",
        "syllables": [
          "teacher's",
          "de",
          "sk"
        ],
        "tricky": "ea"
      },
      {
        "id": "g4s1-u1-computer",
        "unitId": "g4s1-u1",
        "en": "computer",
        "zh": "计算机；电脑",
        "phonetic": "/kəmˈpjuːtər/",
        "emoji": "💻",
        "syllables": [
          "comp",
          "u",
          "ter"
        ],
        "tricky": "o"
      },
      {
        "id": "g4s1-u1-fan",
        "unitId": "g4s1-u1",
        "en": "fan",
        "zh": "风扇；迷",
        "phonetic": "/fæn/",
        "emoji": "🏫",
        "syllables": [
          "f",
          "an"
        ],
        "tricky": "a"
      },
      {
        "id": "g4s1-u1-wall",
        "unitId": "g4s1-u1",
        "en": "wall",
        "zh": "墙壁；围墙",
        "phonetic": "/wɔːl/",
        "emoji": "🏫",
        "syllables": [
          "wa",
          "ll"
        ],
        "tricky": "a"
      },
      {
        "id": "g4s1-u1-floor",
        "unitId": "g4s1-u1",
        "en": "floor",
        "zh": "地板；地面",
        "phonetic": "/flɔːr/",
        "emoji": "🏫",
        "syllables": [
          "flo",
          "or"
        ],
        "tricky": "oor"
      },
      {
        "id": "g4s1-u1-really",
        "unitId": "g4s1-u1",
        "en": "really",
        "zh": "真的",
        "phonetic": "/ˈriːəli/",
        "emoji": "🏫",
        "syllables": [
          "rea",
          "lly"
        ],
        "tricky": "ea"
      },
      {
        "id": "g4s1-u1-near",
        "unitId": "g4s1-u1",
        "en": "near",
        "zh": "在……附近",
        "phonetic": "/nɪr/",
        "emoji": "🏫",
        "syllables": [
          "ne",
          "ar"
        ],
        "tricky": "ear"
      },
      {
        "id": "g4s1-u1-tv",
        "unitId": "g4s1-u1",
        "en": "TV",
        "zh": "电视",
        "phonetic": "/ˌtiː ˈviː/",
        "emoji": "🎬",
        "syllables": [
          "TV"
        ],
        "tricky": "T"
      },
      {
        "id": "g4s1-u1-clean",
        "unitId": "g4s1-u1",
        "en": "clean",
        "zh": "打扫；干净的",
        "phonetic": "/kliːn/",
        "emoji": "🏫",
        "syllables": [
          "cle",
          "an"
        ],
        "tricky": "ea"
      },
      {
        "id": "g4s1-u1-help",
        "unitId": "g4s1-u1",
        "en": "help",
        "zh": "帮助；补救办法",
        "phonetic": "/help/",
        "emoji": "🏫",
        "syllables": [
          "he",
          "lp"
        ],
        "tricky": "e"
      },
      {
        "id": "g4s1-u1-schoolbag",
        "unitId": "g4s1-u1",
        "en": "schoolbag",
        "zh": "书包",
        "phonetic": "/ˈskuːlˌbæɡ/",
        "emoji": "🏫",
        "syllables": [
          "sch",
          "ool",
          "bag"
        ],
        "tricky": "ch"
      },
      {
        "id": "g4s1-u1-maths-book",
        "unitId": "g4s1-u1",
        "en": "maths book",
        "zh": "数学书",
        "phonetic": "",
        "emoji": "📖",
        "syllables": [
          "mat",
          "hs",
          "bo",
          "ok"
        ],
        "tricky": "a"
      },
      {
        "id": "g4s1-u1-english-book",
        "unitId": "g4s1-u1",
        "en": "English book",
        "zh": "英语书；英文书",
        "phonetic": "",
        "emoji": "📖",
        "syllables": [
          "En",
          "gl",
          "ish",
          "bo",
          "ok"
        ],
        "tricky": "E"
      },
      {
        "id": "g4s1-u1-chinese-book",
        "unitId": "g4s1-u1",
        "en": "Chinese book",
        "zh": "语文书；中文书",
        "phonetic": "",
        "emoji": "📖",
        "syllables": [
          "Chi",
          "ne",
          "se",
          "bo",
          "ok"
        ],
        "tricky": "Ch"
      },
      {
        "id": "g4s1-u1-storybook",
        "unitId": "g4s1-u1",
        "en": "storybook",
        "zh": "故事书；小说",
        "phonetic": "/ˈstɔːribʊk/",
        "emoji": "🏫",
        "syllables": [
          "sto",
          "ry",
          "book"
        ],
        "tricky": "o"
      }
    ]
  },
  {
    "id": "g4s1-u2",
    "edition": "pep",
    "grade": "g4s1",
    "gradeLabel": "四年级上册",
    "unitLabel": "Unit 2",
    "title": "魔法大书包",
    "icon": "🎒",
    "themeColor": "#54A0FF",
    "bossSkin": "boss_dj",
    "bossName": "DJ 墨水大魔王",
    "sticker": {
      "id": "st-g4s1-u2",
      "name": "书包小达人",
      "icon": "🎒",
      "desc": "攻克 四年级上册 Unit 2《魔法大书包》解锁"
    },
    "words": [
      {
        "id": "g4s1-u2-candy",
        "unitId": "g4s1-u2",
        "en": "candy",
        "zh": "糖果",
        "phonetic": "/ˈkændi/",
        "emoji": "🍬",
        "syllables": [
          "can",
          "dy"
        ],
        "tricky": "a"
      },
      {
        "id": "g4s1-u2-notebook",
        "unitId": "g4s1-u2",
        "en": "notebook",
        "zh": "笔记本",
        "phonetic": "/ˈnoʊtbʊk/",
        "emoji": "📖",
        "syllables": [
          "no",
          "te",
          "book"
        ],
        "tricky": "o"
      },
      {
        "id": "g4s1-u2-toy",
        "unitId": "g4s1-u2",
        "en": "toy",
        "zh": "玩具",
        "phonetic": "/tɔɪ/",
        "emoji": "🎒",
        "syllables": [
          "t",
          "oy"
        ],
        "tricky": "oy"
      },
      {
        "id": "g4s1-u2-key",
        "unitId": "g4s1-u2",
        "en": "key",
        "zh": "钥匙；关键",
        "phonetic": "/kiː/",
        "emoji": "🎒",
        "syllables": [
          "k",
          "ey"
        ],
        "tricky": "e"
      },
      {
        "id": "g4s1-u2-wow",
        "unitId": "g4s1-u2",
        "en": "wow",
        "zh": "哇；太棒了",
        "phonetic": "/waʊ/",
        "emoji": "🎒",
        "syllables": [
          "w",
          "ow"
        ],
        "tricky": "ow"
      },
      {
        "id": "g4s1-u2-lost",
        "unitId": "g4s1-u2",
        "en": "lost",
        "zh": "失去的；迷惑的",
        "phonetic": "/lɔːst/",
        "emoji": "🎒",
        "syllables": [
          "lo",
          "st"
        ],
        "tricky": "o"
      },
      {
        "id": "g4s1-u2-so-much",
        "unitId": "g4s1-u2",
        "en": "so much",
        "zh": "和…一样多；就只那么多",
        "phonetic": "/soʊ mʌtʃ/",
        "emoji": "🎒",
        "syllables": [
          "so",
          "mu",
          "ch"
        ],
        "tricky": "o"
      },
      {
        "id": "g4s1-u2-cute",
        "unitId": "g4s1-u2",
        "en": "cute",
        "zh": "可爱的；漂亮的",
        "phonetic": "/kjuːt/",
        "emoji": "🎒",
        "syllables": [
          "cu",
          "te"
        ],
        "tricky": "u"
      },
      {
        "id": "g4s1-u2-strong",
        "unitId": "g4s1-u2",
        "en": "strong",
        "zh": "坚强的；强壮的",
        "phonetic": "/strɔːŋ/",
        "emoji": "🎒",
        "syllables": [
          "str",
          "ong"
        ],
        "tricky": "o"
      },
      {
        "id": "g4s1-u2-friendly",
        "unitId": "g4s1-u2",
        "en": "friendly",
        "zh": "友好的；亲切的",
        "phonetic": "/ˈfrendli/",
        "emoji": "🎒",
        "syllables": [
          "fr",
          "ien",
          "dly"
        ],
        "tricky": "ie"
      },
      {
        "id": "g4s1-u2-quiet",
        "unitId": "g4s1-u2",
        "en": "quiet",
        "zh": "安静；和平",
        "phonetic": "/ˈkwaɪət/",
        "emoji": "🎒",
        "syllables": [
          "qui",
          "et"
        ],
        "tricky": "qu"
      },
      {
        "id": "g4s1-u2-hair",
        "unitId": "g4s1-u2",
        "en": "hair",
        "zh": "头发",
        "phonetic": "/her/",
        "emoji": "😊",
        "syllables": [
          "ha",
          "ir"
        ],
        "tricky": "air"
      },
      {
        "id": "g4s1-u2-shoe",
        "unitId": "g4s1-u2",
        "en": "shoe",
        "zh": "鞋；蹄铁",
        "phonetic": "/ʃuː/",
        "emoji": "👟",
        "syllables": [
          "sh",
          "oe"
        ],
        "tricky": "sh"
      },
      {
        "id": "g4s1-u2-glasses",
        "unitId": "g4s1-u2",
        "en": "glasses",
        "zh": "眼镜；玻璃",
        "phonetic": "/ˈɡlæsɪz/",
        "emoji": "🎒",
        "syllables": [
          "gl",
          "as",
          "ses"
        ],
        "tricky": "a"
      },
      {
        "id": "g4s1-u2-his",
        "unitId": "g4s1-u2",
        "en": "his",
        "zh": "他的",
        "phonetic": "/hɪz/",
        "emoji": "🎒",
        "syllables": [
          "h",
          "is"
        ],
        "tricky": "i"
      },
      {
        "id": "g4s1-u2-or",
        "unitId": "g4s1-u2",
        "en": "or",
        "zh": "或者；还是",
        "phonetic": "/ɔːr/",
        "emoji": "🎒",
        "syllables": [
          "or"
        ],
        "tricky": "o"
      },
      {
        "id": "g4s1-u2-right",
        "unitId": "g4s1-u2",
        "en": "right",
        "zh": "右；正确的",
        "phonetic": "/raɪt/",
        "emoji": "🎒",
        "syllables": [
          "rig",
          "ht"
        ],
        "tricky": "igh"
      },
      {
        "id": "g4s1-u2-hat",
        "unitId": "g4s1-u2",
        "en": "hat",
        "zh": "帽子",
        "phonetic": "/hæt/",
        "emoji": "🧢",
        "syllables": [
          "h",
          "at"
        ],
        "tricky": "a"
      },
      {
        "id": "g4s1-u2-her",
        "unitId": "g4s1-u2",
        "en": "her",
        "zh": "她的",
        "phonetic": "/hər/",
        "emoji": "🎒",
        "syllables": [
          "h",
          "er"
        ],
        "tricky": "e"
      },
      {
        "id": "g4s1-u2-bedroom",
        "unitId": "g4s1-u2",
        "en": "bedroom",
        "zh": "卧室",
        "phonetic": "/ˈbedruːm/",
        "emoji": "🛋️",
        "syllables": [
          "be",
          "dr",
          "oom"
        ],
        "tricky": "e"
      },
      {
        "id": "g4s1-u2-living-room",
        "unitId": "g4s1-u2",
        "en": "living room",
        "zh": "客厅；起居室",
        "phonetic": "/ˈlɪvɪŋ ruːm/",
        "emoji": "🎒",
        "syllables": [
          "li",
          "ving",
          "ro",
          "om"
        ],
        "tricky": "i"
      }
    ]
  },
  {
    "id": "g4s1-u3",
    "edition": "pep",
    "grade": "g4s1",
    "gradeLabel": "四年级上册",
    "unitLabel": "Unit 3",
    "title": "温馨小家屋",
    "icon": "🛋️",
    "themeColor": "#10AC84",
    "bossSkin": "boss_octo",
    "bossName": "深海章鱼机甲王",
    "sticker": {
      "id": "st-g4s1-u3",
      "name": "家居整理师",
      "icon": "🛋️",
      "desc": "攻克 四年级上册 Unit 3《温馨小家屋》解锁"
    },
    "words": [
      {
        "id": "g4s1-u3-study",
        "unitId": "g4s1-u3",
        "en": "study",
        "zh": "书房；学习",
        "phonetic": "/ˈstʌdi/",
        "emoji": "🛋️",
        "syllables": [
          "stu",
          "dy"
        ],
        "tricky": "u"
      },
      {
        "id": "g4s1-u3-kitchen",
        "unitId": "g4s1-u3",
        "en": "kitchen",
        "zh": "厨房；炊具",
        "phonetic": "/ˈkɪtʃɪn/",
        "emoji": "🍳",
        "syllables": [
          "ki",
          "tc",
          "hen"
        ],
        "tricky": "i"
      },
      {
        "id": "g4s1-u3-bathroom",
        "unitId": "g4s1-u3",
        "en": "bathroom",
        "zh": "浴室；厕所",
        "phonetic": "/ˈbæθruːm/",
        "emoji": "🛋️",
        "syllables": [
          "ba",
          "thr",
          "oom"
        ],
        "tricky": "a"
      },
      {
        "id": "g4s1-u3-bed",
        "unitId": "g4s1-u3",
        "en": "bed",
        "zh": "床；基础",
        "phonetic": "/bed/",
        "emoji": "🛋️",
        "syllables": [
          "b",
          "ed"
        ],
        "tricky": "e"
      },
      {
        "id": "g4s1-u3-phone",
        "unitId": "g4s1-u3",
        "en": "phone",
        "zh": "电话；耳机",
        "phonetic": "/foʊn/",
        "emoji": "🛋️",
        "syllables": [
          "pho",
          "ne"
        ],
        "tricky": "ph"
      },
      {
        "id": "g4s1-u3-table",
        "unitId": "g4s1-u3",
        "en": "table",
        "zh": "桌子；表格",
        "phonetic": "/ˈteɪbl/",
        "emoji": "🛋️",
        "syllables": [
          "tab",
          "le"
        ],
        "tricky": "a"
      },
      {
        "id": "g4s1-u3-sofa",
        "unitId": "g4s1-u3",
        "en": "sofa",
        "zh": "沙发",
        "phonetic": "/ˈsoʊfə/",
        "emoji": "🛋️",
        "syllables": [
          "so",
          "fa"
        ],
        "tricky": "o"
      },
      {
        "id": "g4s1-u3-fridge",
        "unitId": "g4s1-u3",
        "en": "fridge",
        "zh": "电冰箱",
        "phonetic": "/frɪdʒ/",
        "emoji": "🍳",
        "syllables": [
          "fri",
          "dge"
        ],
        "tricky": "i"
      },
      {
        "id": "g4s1-u3-find",
        "unitId": "g4s1-u3",
        "en": "find",
        "zh": "找到；发现",
        "phonetic": "/faɪnd/",
        "emoji": "🛋️",
        "syllables": [
          "fi",
          "nd"
        ],
        "tricky": "i"
      },
      {
        "id": "g4s1-u3-them",
        "unitId": "g4s1-u3",
        "en": "them",
        "zh": "他们；它们",
        "phonetic": "/ðəm/",
        "emoji": "🛋️",
        "syllables": [
          "th",
          "em"
        ],
        "tricky": "th"
      },
      {
        "id": "g4s1-u3-beef",
        "unitId": "g4s1-u3",
        "en": "beef",
        "zh": "牛肉；肌肉",
        "phonetic": "/biːf/",
        "emoji": "🛋️",
        "syllables": [
          "be",
          "ef"
        ],
        "tricky": "ee"
      },
      {
        "id": "g4s1-u3-chicken",
        "unitId": "g4s1-u3",
        "en": "chicken",
        "zh": "鸡肉；小鸡",
        "phonetic": "/ˈtʃɪkɪn/",
        "emoji": "🐔",
        "syllables": [
          "ch",
          "ic",
          "ken"
        ],
        "tricky": "ch"
      },
      {
        "id": "g4s1-u3-noodles",
        "unitId": "g4s1-u3",
        "en": "noodles",
        "zh": "面条；挂面",
        "phonetic": "/ˈnuːd(ə)lz/",
        "emoji": "🛋️",
        "syllables": [
          "no",
          "od",
          "les"
        ],
        "tricky": "oo"
      },
      {
        "id": "g4s1-u3-soup",
        "unitId": "g4s1-u3",
        "en": "soup",
        "zh": "汤；羹",
        "phonetic": "/suːp/",
        "emoji": "🛋️",
        "syllables": [
          "so",
          "up"
        ],
        "tricky": "ou"
      },
      {
        "id": "g4s1-u3-vegetable",
        "unitId": "g4s1-u3",
        "en": "vegetable",
        "zh": "蔬菜；植物",
        "phonetic": "/ˈvedʒtəbl/",
        "emoji": "🥗",
        "syllables": [
          "ve",
          "ge",
          "table"
        ],
        "tricky": "e"
      },
      {
        "id": "g4s1-u3-chopsticks",
        "unitId": "g4s1-u3",
        "en": "chopsticks",
        "zh": "筷子",
        "phonetic": "/ˈtʃɑːpstɪks/",
        "emoji": "🛋️",
        "syllables": [
          "cho",
          "pst",
          "icks"
        ],
        "tricky": "ch"
      },
      {
        "id": "g4s1-u3-bowl",
        "unitId": "g4s1-u3",
        "en": "bowl",
        "zh": "碗；木球",
        "phonetic": "/boʊl/",
        "emoji": "🛋️",
        "syllables": [
          "bo",
          "wl"
        ],
        "tricky": "ow"
      },
      {
        "id": "g4s1-u3-fork",
        "unitId": "g4s1-u3",
        "en": "fork",
        "zh": "叉；餐叉",
        "phonetic": "/fɔːrk/",
        "emoji": "🛋️",
        "syllables": [
          "fo",
          "rk"
        ],
        "tricky": "o"
      },
      {
        "id": "g4s1-u3-knife",
        "unitId": "g4s1-u3",
        "en": "knife",
        "zh": "刀；匕首",
        "phonetic": "/naɪf/",
        "emoji": "🛋️",
        "syllables": [
          "kni",
          "fe"
        ],
        "tricky": "i"
      },
      {
        "id": "g4s1-u3-spoon",
        "unitId": "g4s1-u3",
        "en": "spoon",
        "zh": "匙；勺子",
        "phonetic": "/spuːn/",
        "emoji": "🛋️",
        "syllables": [
          "spo",
          "on"
        ],
        "tricky": "oo"
      },
      {
        "id": "g4s1-u3-dinner",
        "unitId": "g4s1-u3",
        "en": "dinner",
        "zh": "晚餐；晚宴",
        "phonetic": "/ˈdɪnər/",
        "emoji": "🍽️",
        "syllables": [
          "dinn",
          "er"
        ],
        "tricky": "i"
      }
    ]
  },
  {
    "id": "g4s1-u4",
    "edition": "pep",
    "grade": "g4s1",
    "gradeLabel": "四年级上册",
    "unitLabel": "Unit 4",
    "title": "家人与职业",
    "icon": "👨‍👩‍👧",
    "themeColor": "#FF6B6B",
    "bossSkin": "boss_dino",
    "bossName": "积木暴龙霸王",
    "sticker": {
      "id": "st-g4s1-u4",
      "name": "暖心小帮手",
      "icon": "👨‍👩‍👧",
      "desc": "攻克 四年级上册 Unit 4《家人与职业》解锁"
    },
    "words": [
      {
        "id": "g4s1-u4-ready",
        "unitId": "g4s1-u4",
        "en": "ready",
        "zh": "现款；预备好的状态",
        "phonetic": "/ˈredi/",
        "emoji": "👨‍👩‍👧",
        "syllables": [
          "rea",
          "dy"
        ],
        "tricky": "ea"
      },
      {
        "id": "g4s1-u4-help-yourself",
        "unitId": "g4s1-u4",
        "en": "help yourself",
        "zh": "请自便",
        "phonetic": "",
        "emoji": "👨‍👩‍👧",
        "syllables": [
          "he",
          "lp",
          "yo",
          "urs",
          "elf"
        ],
        "tricky": "e"
      },
      {
        "id": "g4s1-u4-pass",
        "unitId": "g4s1-u4",
        "en": "pass",
        "zh": "及格；经过",
        "phonetic": "/pæs/",
        "emoji": "👨‍👩‍👧",
        "syllables": [
          "pa",
          "ss"
        ],
        "tricky": "a"
      },
      {
        "id": "g4s1-u4-try",
        "unitId": "g4s1-u4",
        "en": "try",
        "zh": "尝试；努力",
        "phonetic": "/traɪ/",
        "emoji": "👨‍👩‍👧",
        "syllables": [
          "t",
          "ry"
        ],
        "tricky": "ry"
      },
      {
        "id": "g4s1-u4-parents",
        "unitId": "g4s1-u4",
        "en": "parents",
        "zh": "父母",
        "phonetic": "/'perənts/",
        "emoji": "👨‍👩‍👧",
        "syllables": [
          "pa",
          "re",
          "nts"
        ],
        "tricky": "a"
      },
      {
        "id": "g4s1-u4-cousin",
        "unitId": "g4s1-u4",
        "en": "cousin",
        "zh": "堂(表)兄弟姐妹",
        "phonetic": "/ˈkʌzn/",
        "emoji": "👨‍👩‍👧",
        "syllables": [
          "cou",
          "sin"
        ],
        "tricky": "ou"
      },
      {
        "id": "g4s1-u4-uncle",
        "unitId": "g4s1-u4",
        "en": "uncle",
        "zh": "叔叔；伯伯",
        "phonetic": "/ˈʌŋkl/",
        "emoji": "👨‍👩‍👧",
        "syllables": [
          "unc",
          "le"
        ],
        "tricky": "u"
      },
      {
        "id": "g4s1-u4-aunt",
        "unitId": "g4s1-u4",
        "en": "aunt",
        "zh": "阿姨；姑姑",
        "phonetic": "/ænt/",
        "emoji": "👨‍👩‍👧",
        "syllables": [
          "au",
          "nt"
        ],
        "tricky": "au"
      },
      {
        "id": "g4s1-u4-baby-brother",
        "unitId": "g4s1-u4",
        "en": "baby brother",
        "zh": "小弟弟",
        "phonetic": "",
        "emoji": "👨‍👩‍👧",
        "syllables": [
          "ba",
          "by",
          "br",
          "ot",
          "her"
        ],
        "tricky": "a"
      },
      {
        "id": "g4s1-u4-doctor",
        "unitId": "g4s1-u4",
        "en": "doctor",
        "zh": "修理；篡改",
        "phonetic": "/ˈdɑːktər/",
        "emoji": "🩺",
        "syllables": [
          "doct",
          "or"
        ],
        "tricky": "o"
      },
      {
        "id": "g4s1-u4-cook",
        "unitId": "g4s1-u4",
        "en": "cook",
        "zh": "厨师；厨子",
        "phonetic": "/kʊk/",
        "emoji": "🍳",
        "syllables": [
          "co",
          "ok"
        ],
        "tricky": "oo"
      },
      {
        "id": "g4s1-u4-driver",
        "unitId": "g4s1-u4",
        "en": "driver",
        "zh": "驾驶员；驱动程序",
        "phonetic": "/ˈdraɪvər/",
        "emoji": "👨‍👩‍👧",
        "syllables": [
          "dri",
          "ver"
        ],
        "tricky": "i"
      },
      {
        "id": "g4s1-u4-farmer",
        "unitId": "g4s1-u4",
        "en": "farmer",
        "zh": "农夫；农民",
        "phonetic": "/ˈfɑːrmər/",
        "emoji": "👨‍👩‍👧",
        "syllables": [
          "farm",
          "er"
        ],
        "tricky": "a"
      },
      {
        "id": "g4s1-u4-nurse",
        "unitId": "g4s1-u4",
        "en": "nurse",
        "zh": "看护；护理",
        "phonetic": "/nɜːrs/",
        "emoji": "🩺",
        "syllables": [
          "nur",
          "se"
        ],
        "tricky": "u"
      },
      {
        "id": "g4s1-u4-people",
        "unitId": "g4s1-u4",
        "en": "people",
        "zh": "人；人类",
        "phonetic": "/ˈpiːpl/",
        "emoji": "👨‍👩‍👧",
        "syllables": [
          "peo",
          "ple"
        ],
        "tricky": "eo"
      },
      {
        "id": "g4s1-u4-but",
        "unitId": "g4s1-u4",
        "en": "but",
        "zh": "但是",
        "phonetic": "/bət/",
        "emoji": "👨‍👩‍👧",
        "syllables": [
          "b",
          "ut"
        ],
        "tricky": "u"
      },
      {
        "id": "g4s1-u4-little",
        "unitId": "g4s1-u4",
        "en": "little",
        "zh": "小的；很少的",
        "phonetic": "/ˈlɪtl/",
        "emoji": "👨‍👩‍👧",
        "syllables": [
          "litt",
          "le"
        ],
        "tricky": "i"
      },
      {
        "id": "g4s1-u4-puppy",
        "unitId": "g4s1-u4",
        "en": "puppy",
        "zh": "小狗；幼犬",
        "phonetic": "/ˈpʌpi/",
        "emoji": "👨‍👩‍👧",
        "syllables": [
          "pup",
          "py"
        ],
        "tricky": "u"
      },
      {
        "id": "g4s1-u4-football-player",
        "unitId": "g4s1-u4",
        "en": "football player",
        "zh": "足球运动员；球员",
        "phonetic": "",
        "emoji": "⚽",
        "syllables": [
          "fo",
          "otb",
          "all",
          "pla",
          "yer"
        ],
        "tricky": "oo"
      },
      {
        "id": "g4s1-u4-job",
        "unitId": "g4s1-u4",
        "en": "job",
        "zh": "工作；职业",
        "phonetic": "/dʒɑːb/",
        "emoji": "👨‍👩‍👧",
        "syllables": [
          "j",
          "ob"
        ],
        "tricky": "o"
      },
      {
        "id": "g4s1-u4-basketball",
        "unitId": "g4s1-u4",
        "en": "basketball",
        "zh": "篮球；篮球运动",
        "phonetic": "/ˈbæskɪtbɔːl/",
        "emoji": "⚽",
        "syllables": [
          "bask",
          "etb",
          "all"
        ],
        "tricky": "a"
      }
    ]
  },
  {
    "id": "g4s2-u1",
    "edition": "pep",
    "grade": "g4s2",
    "gradeLabel": "四年级下册",
    "unitLabel": "Unit 1",
    "title": "校园探索队",
    "icon": "🏫",
    "themeColor": "#A55EEA",
    "bossSkin": "boss_dj",
    "bossName": "DJ 墨水大魔王",
    "sticker": {
      "id": "st-g4s2-u1",
      "name": "校园导航员",
      "icon": "🏫",
      "desc": "攻克 四年级下册 Unit 1《校园探索队》解锁"
    },
    "words": [
      {
        "id": "g4s2-u1-first-floor",
        "unitId": "g4s2-u1",
        "en": "first floor",
        "zh": "一楼",
        "phonetic": "/fɝ​st flɔr/",
        "emoji": "🏅",
        "syllables": [
          "fir",
          "st",
          "flo",
          "or"
        ],
        "tricky": "i"
      },
      {
        "id": "g4s2-u1-second-floor",
        "unitId": "g4s2-u1",
        "en": "second floor",
        "zh": "二楼",
        "phonetic": "",
        "emoji": "🏅",
        "syllables": [
          "se",
          "cond",
          "flo",
          "or"
        ],
        "tricky": "e"
      },
      {
        "id": "g4s2-u1-teacher-s-office",
        "unitId": "g4s2-u1",
        "en": "teacher's office",
        "zh": "教师办公室",
        "phonetic": "",
        "emoji": "🏫",
        "syllables": [
          "teacher's",
          "off",
          "i",
          "ce"
        ],
        "tricky": "ea"
      },
      {
        "id": "g4s2-u1-library",
        "unitId": "g4s2-u1",
        "en": "library",
        "zh": "图书馆；藏书室",
        "phonetic": "/ˈlaɪbreri/",
        "emoji": "📖",
        "syllables": [
          "libr",
          "a",
          "ry"
        ],
        "tricky": "i"
      },
      {
        "id": "g4s2-u1-playground",
        "unitId": "g4s2-u1",
        "en": "playground",
        "zh": "运动场；操场",
        "phonetic": "/ˈpleɪɡraʊnd/",
        "emoji": "🏫",
        "syllables": [
          "pla",
          "ygr",
          "ound"
        ],
        "tricky": "ay"
      },
      {
        "id": "g4s2-u1-computer-room",
        "unitId": "g4s2-u1",
        "en": "computer room",
        "zh": "计算机房",
        "phonetic": "",
        "emoji": "💻",
        "syllables": [
          "comp",
          "u",
          "ter",
          "ro",
          "om"
        ],
        "tricky": "o"
      },
      {
        "id": "g4s2-u1-art-room",
        "unitId": "g4s2-u1",
        "en": "art room",
        "zh": "美术室",
        "phonetic": "",
        "emoji": "✏️",
        "syllables": [
          "art",
          "ro",
          "om"
        ],
        "tricky": "a"
      },
      {
        "id": "g4s2-u1-music-room",
        "unitId": "g4s2-u1",
        "en": "music room",
        "zh": "音乐室",
        "phonetic": "",
        "emoji": "🎵",
        "syllables": [
          "mu",
          "sic",
          "ro",
          "om"
        ],
        "tricky": "u"
      },
      {
        "id": "g4s2-u1-next-to",
        "unitId": "g4s2-u1",
        "en": "next to",
        "zh": "紧挨着；在……旁",
        "phonetic": "",
        "emoji": "🏫",
        "syllables": [
          "ne",
          "xt",
          "to"
        ],
        "tricky": "e"
      },
      {
        "id": "g4s2-u1-homework",
        "unitId": "g4s2-u1",
        "en": "homework",
        "zh": "家庭作业；课外作业",
        "phonetic": "/ˈhoʊmwɜːrk/",
        "emoji": "🏫",
        "syllables": [
          "ho",
          "me",
          "work"
        ],
        "tricky": "o"
      },
      {
        "id": "g4s2-u1-class",
        "unitId": "g4s2-u1",
        "en": "class",
        "zh": "阶级；班级",
        "phonetic": "/klæs/",
        "emoji": "🏫",
        "syllables": [
          "cla",
          "ss"
        ],
        "tricky": "a"
      },
      {
        "id": "g4s2-u1-forty",
        "unitId": "g4s2-u1",
        "en": "forty",
        "zh": "四十",
        "phonetic": "/ˈfɔːrti/",
        "emoji": "🔢",
        "syllables": [
          "for",
          "ty"
        ],
        "tricky": "o"
      },
      {
        "id": "g4s2-u1-way",
        "unitId": "g4s2-u1",
        "en": "way",
        "zh": "方法；道路",
        "phonetic": "/weɪ/",
        "emoji": "🏫",
        "syllables": [
          "w",
          "ay"
        ],
        "tricky": "ay"
      },
      {
        "id": "g4s2-u1-breakfast",
        "unitId": "g4s2-u1",
        "en": "breakfast",
        "zh": "早餐；早饭",
        "phonetic": "/ˈbrekfəst/",
        "emoji": "🍽️",
        "syllables": [
          "bre",
          "akf",
          "ast"
        ],
        "tricky": "ea"
      },
      {
        "id": "g4s2-u1-english-class",
        "unitId": "g4s2-u1",
        "en": "English class",
        "zh": "英语课；英文课",
        "phonetic": "",
        "emoji": "🏫",
        "syllables": [
          "En",
          "gl",
          "ish",
          "cla",
          "ss"
        ],
        "tricky": "E"
      },
      {
        "id": "g4s2-u1-lunch",
        "unitId": "g4s2-u1",
        "en": "lunch",
        "zh": "午餐；午饭",
        "phonetic": "/lʌntʃ/",
        "emoji": "🍽️",
        "syllables": [
          "lun",
          "ch"
        ],
        "tricky": "u"
      },
      {
        "id": "g4s2-u1-music-class",
        "unitId": "g4s2-u1",
        "en": "music class",
        "zh": "音乐课",
        "phonetic": "",
        "emoji": "🏫",
        "syllables": [
          "mu",
          "sic",
          "cla",
          "ss"
        ],
        "tricky": "u"
      },
      {
        "id": "g4s2-u1-pe-class",
        "unitId": "g4s2-u1",
        "en": "PE class",
        "zh": "体育课",
        "phonetic": "",
        "emoji": "🏫",
        "syllables": [
          "PE",
          "cla",
          "ss"
        ],
        "tricky": "E"
      },
      {
        "id": "g4s2-u1-dinner",
        "unitId": "g4s2-u1",
        "en": "dinner",
        "zh": "晚餐；晚宴",
        "phonetic": "/ˈdɪnər/",
        "emoji": "🍽️",
        "syllables": [
          "dinn",
          "er"
        ],
        "tricky": "i"
      },
      {
        "id": "g4s2-u1-get-up",
        "unitId": "g4s2-u1",
        "en": "get up",
        "zh": "起床；起身",
        "phonetic": "/ɡet ʌp/",
        "emoji": "🏫",
        "syllables": [
          "get",
          "up"
        ],
        "tricky": "e"
      },
      {
        "id": "g4s2-u1-go-to-school",
        "unitId": "g4s2-u1",
        "en": "go to school",
        "zh": "到校上课；上学去",
        "phonetic": "",
        "emoji": "🏫",
        "syllables": [
          "go",
          "to",
          "sch",
          "ool"
        ],
        "tricky": "o"
      },
      {
        "id": "g4s2-u1-go-home",
        "unitId": "g4s2-u1",
        "en": "go home",
        "zh": "回家；死",
        "phonetic": "",
        "emoji": "🏃",
        "syllables": [
          "go",
          "ho",
          "me"
        ],
        "tricky": "o"
      },
      {
        "id": "g4s2-u1-go-to-bed",
        "unitId": "g4s2-u1",
        "en": "go to bed",
        "zh": "睡；同床",
        "phonetic": "",
        "emoji": "🏃",
        "syllables": [
          "go",
          "to",
          "bed"
        ],
        "tricky": "o"
      },
      {
        "id": "g4s2-u1-over",
        "unitId": "g4s2-u1",
        "en": "over",
        "zh": "结束；越过",
        "phonetic": "/ˈoʊvər/",
        "emoji": "🏫",
        "syllables": [
          "ov",
          "er"
        ],
        "tricky": "o"
      },
      {
        "id": "g4s2-u1-now",
        "unitId": "g4s2-u1",
        "en": "now",
        "zh": "现在；如今",
        "phonetic": "/naʊ/",
        "emoji": "🏫",
        "syllables": [
          "n",
          "ow"
        ],
        "tricky": "ow"
      },
      {
        "id": "g4s2-u1-o-clock",
        "unitId": "g4s2-u1",
        "en": "o'clock",
        "zh": "…点钟",
        "phonetic": "",
        "emoji": "⏰",
        "syllables": [
          "o'clock"
        ],
        "tricky": "o"
      }
    ]
  },
  {
    "id": "g4s2-u2",
    "edition": "pep",
    "grade": "g4s2",
    "gradeLabel": "四年级下册",
    "unitLabel": "Unit 2",
    "title": "时间与天气",
    "icon": "☀️",
    "themeColor": "#00D2D3",
    "bossSkin": "boss_octo",
    "bossName": "深海章鱼机甲王",
    "sticker": {
      "id": "st-g4s2-u2",
      "name": "小小气象员",
      "icon": "☀️",
      "desc": "攻克 四年级下册 Unit 2《时间与天气》解锁"
    },
    "words": [
      {
        "id": "g4s2-u2-kid",
        "unitId": "g4s2-u2",
        "en": "kid",
        "zh": "小孩",
        "phonetic": "/kɪd/",
        "emoji": "👨‍👩‍👧",
        "syllables": [
          "k",
          "id"
        ],
        "tricky": "i"
      },
      {
        "id": "g4s2-u2-thirty",
        "unitId": "g4s2-u2",
        "en": "thirty",
        "zh": "三十",
        "phonetic": "/ˈθɜːrti/",
        "emoji": "🔢",
        "syllables": [
          "thi",
          "rty"
        ],
        "tricky": "th"
      },
      {
        "id": "g4s2-u2-hurry-up",
        "unitId": "g4s2-u2",
        "en": "hurry up",
        "zh": "赶快",
        "phonetic": "/'hɜːrɪ ʌp/",
        "emoji": "☀️",
        "syllables": [
          "hur",
          "ry",
          "up"
        ],
        "tricky": "u"
      },
      {
        "id": "g4s2-u2-come-on",
        "unitId": "g4s2-u2",
        "en": "come on",
        "zh": "加油；快点",
        "phonetic": "",
        "emoji": "☀️",
        "syllables": [
          "co",
          "me",
          "on"
        ],
        "tricky": "o"
      },
      {
        "id": "g4s2-u2-just-a-minute",
        "unitId": "g4s2-u2",
        "en": "just a minute",
        "zh": "等一下",
        "phonetic": "",
        "emoji": "⏰",
        "syllables": [
          "ju",
          "st",
          "a",
          "mi",
          "nu",
          "te"
        ],
        "tricky": "u"
      },
      {
        "id": "g4s2-u2-cold",
        "unitId": "g4s2-u2",
        "en": "cold",
        "zh": "寒冷的；感冒",
        "phonetic": "/kəʊld/",
        "emoji": "❄️",
        "syllables": [
          "co",
          "ld"
        ],
        "tricky": "o"
      },
      {
        "id": "g4s2-u2-cool",
        "unitId": "g4s2-u2",
        "en": "cool",
        "zh": "凉爽的；酷的",
        "phonetic": "/kuːl/",
        "emoji": "🍁",
        "syllables": [
          "co",
          "ol"
        ],
        "tricky": "oo"
      },
      {
        "id": "g4s2-u2-warm",
        "unitId": "g4s2-u2",
        "en": "warm",
        "zh": "温暖的",
        "phonetic": "/wɔːrm/",
        "emoji": "☀️",
        "syllables": [
          "wa",
          "rm"
        ],
        "tricky": "a"
      },
      {
        "id": "g4s2-u2-hot",
        "unitId": "g4s2-u2",
        "en": "hot",
        "zh": "热的；辣的",
        "phonetic": "/hɑːt/",
        "emoji": "☀️",
        "syllables": [
          "h",
          "ot"
        ],
        "tricky": "o"
      },
      {
        "id": "g4s2-u2-sunny",
        "unitId": "g4s2-u2",
        "en": "sunny",
        "zh": "阳光充足的；和煦的",
        "phonetic": "/ˈsʌni/",
        "emoji": "☀️",
        "syllables": [
          "sun",
          "ny"
        ],
        "tricky": "u"
      },
      {
        "id": "g4s2-u2-windy",
        "unitId": "g4s2-u2",
        "en": "windy",
        "zh": "多风的；有风的",
        "phonetic": "/ˈwɪndi/",
        "emoji": "🍁",
        "syllables": [
          "win",
          "dy"
        ],
        "tricky": "i"
      },
      {
        "id": "g4s2-u2-cloudy",
        "unitId": "g4s2-u2",
        "en": "cloudy",
        "zh": "多云的；阴天的",
        "phonetic": "/ˈklaʊdi/",
        "emoji": "☁️",
        "syllables": [
          "clou",
          "dy"
        ],
        "tricky": "ou"
      },
      {
        "id": "g4s2-u2-snowy",
        "unitId": "g4s2-u2",
        "en": "snowy",
        "zh": "下雪的；多雪的",
        "phonetic": "/ˈsnoʊi/",
        "emoji": "☀️",
        "syllables": [
          "sno",
          "wy"
        ],
        "tricky": "ow"
      },
      {
        "id": "g4s2-u2-rainy",
        "unitId": "g4s2-u2",
        "en": "rainy",
        "zh": "下雨的；多雨的",
        "phonetic": "/ˈreɪni/",
        "emoji": "☀️",
        "syllables": [
          "rai",
          "ny"
        ],
        "tricky": "ai"
      },
      {
        "id": "g4s2-u2-outside",
        "unitId": "g4s2-u2",
        "en": "outside",
        "zh": "外面的；外部的",
        "phonetic": "/ˌaʊtˈsaɪd/",
        "emoji": "☀️",
        "syllables": [
          "outs",
          "i",
          "de"
        ],
        "tricky": "ou"
      },
      {
        "id": "g4s2-u2-be-careful",
        "unitId": "g4s2-u2",
        "en": "be careful",
        "zh": "小心；当心",
        "phonetic": "",
        "emoji": "☀️",
        "syllables": [
          "be",
          "ca",
          "re",
          "ful"
        ],
        "tricky": "e"
      },
      {
        "id": "g4s2-u2-weather",
        "unitId": "g4s2-u2",
        "en": "weather",
        "zh": "天气；气象",
        "phonetic": "/ˈweðər/",
        "emoji": "☀️",
        "syllables": [
          "we",
          "at",
          "her"
        ],
        "tricky": "ea"
      },
      {
        "id": "g4s2-u2-new-york",
        "unitId": "g4s2-u2",
        "en": "New York",
        "zh": "【城】纽约州",
        "phonetic": "",
        "emoji": "☀️",
        "syllables": [
          "New",
          "Yo",
          "rk"
        ],
        "tricky": "e"
      },
      {
        "id": "g4s2-u2-how-about",
        "unitId": "g4s2-u2",
        "en": "how about",
        "zh": "怎么样；如何",
        "phonetic": "",
        "emoji": "☀️",
        "syllables": [
          "how",
          "abo",
          "ut"
        ],
        "tricky": "ow"
      },
      {
        "id": "g4s2-u2-degree",
        "unitId": "g4s2-u2",
        "en": "degree",
        "zh": "程度；等级",
        "phonetic": "/dɪˈɡriː/",
        "emoji": "☀️",
        "syllables": [
          "degr",
          "ee"
        ],
        "tricky": "e"
      },
      {
        "id": "g4s2-u2-world",
        "unitId": "g4s2-u2",
        "en": "world",
        "zh": "世界；领域",
        "phonetic": "/wɜːrld/",
        "emoji": "☀️",
        "syllables": [
          "wor",
          "ld"
        ],
        "tricky": "o"
      },
      {
        "id": "g4s2-u2-london",
        "unitId": "g4s2-u2",
        "en": "London",
        "zh": "伦敦",
        "phonetic": "/ˈlʌndən/",
        "emoji": "☀️",
        "syllables": [
          "Lond",
          "on"
        ],
        "tricky": "o"
      },
      {
        "id": "g4s2-u2-moscow",
        "unitId": "g4s2-u2",
        "en": "Moscow",
        "zh": "莫斯科",
        "phonetic": "/ˈmɑːskaʊ/",
        "emoji": "☀️",
        "syllables": [
          "Mosc",
          "ow"
        ],
        "tricky": "o"
      },
      {
        "id": "g4s2-u2-singapore",
        "unitId": "g4s2-u2",
        "en": "Singapore",
        "zh": "新加坡",
        "phonetic": "/ˈsɪŋəpɔːr/",
        "emoji": "☀️",
        "syllables": [
          "Sing",
          "apo",
          "re"
        ],
        "tricky": "i"
      },
      {
        "id": "g4s2-u2-sydney",
        "unitId": "g4s2-u2",
        "en": "Sydney",
        "zh": "悉尼",
        "phonetic": "/ˈsɪdni/",
        "emoji": "☀️",
        "syllables": [
          "Sydn",
          "ey"
        ],
        "tricky": "e"
      },
      {
        "id": "g4s2-u2-fly",
        "unitId": "g4s2-u2",
        "en": "fly",
        "zh": "飞；放飞",
        "phonetic": "/flaɪ/",
        "emoji": "✈️",
        "syllables": [
          "f",
          "ly"
        ],
        "tricky": "ly"
      }
    ]
  },
  {
    "id": "g4s2-u3",
    "edition": "pep",
    "grade": "g4s2",
    "gradeLabel": "四年级下册",
    "unitLabel": "Unit 3",
    "title": "阳光小农场",
    "icon": "🥕",
    "themeColor": "#FF9FF3",
    "bossSkin": "boss_dino",
    "bossName": "积木暴龙霸王",
    "sticker": {
      "id": "st-g4s2-u3",
      "name": "农场小主人",
      "icon": "🥕",
      "desc": "攻克 四年级下册 Unit 3《阳光小农场》解锁"
    },
    "words": [
      {
        "id": "g4s2-u3-love",
        "unitId": "g4s2-u3",
        "en": "love",
        "zh": "恋爱；亲爱的",
        "phonetic": "/lʌv/",
        "emoji": "🥕",
        "syllables": [
          "lo",
          "ve"
        ],
        "tricky": "o"
      },
      {
        "id": "g4s2-u3-tomato",
        "unitId": "g4s2-u3",
        "en": "tomato",
        "zh": "番茄；西红柿",
        "phonetic": "/təˈmeɪtoʊ/",
        "emoji": "🍅",
        "syllables": [
          "to",
          "ma",
          "to"
        ],
        "tricky": "o"
      },
      {
        "id": "g4s2-u3-potato",
        "unitId": "g4s2-u3",
        "en": "potato",
        "zh": "土豆；马铃薯",
        "phonetic": "/pəˈteɪtoʊ/",
        "emoji": "🥔",
        "syllables": [
          "po",
          "ta",
          "to"
        ],
        "tricky": "o"
      },
      {
        "id": "g4s2-u3-green-beans",
        "unitId": "g4s2-u3",
        "en": "green beans",
        "zh": "四季豆；青豆",
        "phonetic": "",
        "emoji": "🟩",
        "syllables": [
          "gre",
          "en",
          "bea",
          "ns"
        ],
        "tricky": "ee"
      },
      {
        "id": "g4s2-u3-carrot",
        "unitId": "g4s2-u3",
        "en": "carrot",
        "zh": "胡萝卜；诱饵",
        "phonetic": "/ˈkærət/",
        "emoji": "🥕",
        "syllables": [
          "carr",
          "ot"
        ],
        "tricky": "a"
      },
      {
        "id": "g4s2-u3-horse",
        "unitId": "g4s2-u3",
        "en": "horse",
        "zh": "马；骑兵",
        "phonetic": "/hɔːrs/",
        "emoji": "🐴",
        "syllables": [
          "hor",
          "se"
        ],
        "tricky": "o"
      },
      {
        "id": "g4s2-u3-cow",
        "unitId": "g4s2-u3",
        "en": "cow",
        "zh": "奶牛；母牛",
        "phonetic": "/kaʊ/",
        "emoji": "🐮",
        "syllables": [
          "c",
          "ow"
        ],
        "tricky": "ow"
      },
      {
        "id": "g4s2-u3-sheep",
        "unitId": "g4s2-u3",
        "en": "sheep",
        "zh": "羊；绵羊",
        "phonetic": "/ʃiːp/",
        "emoji": "🐑",
        "syllables": [
          "she",
          "ep"
        ],
        "tricky": "sh"
      },
      {
        "id": "g4s2-u3-hen",
        "unitId": "g4s2-u3",
        "en": "hen",
        "zh": "母鸡；女人",
        "phonetic": "/hen/",
        "emoji": "🐔",
        "syllables": [
          "h",
          "en"
        ],
        "tricky": "e"
      },
      {
        "id": "g4s2-u3-these",
        "unitId": "g4s2-u3",
        "en": "these",
        "zh": "这些",
        "phonetic": "/ðiːz/",
        "emoji": "🥕",
        "syllables": [
          "the",
          "se"
        ],
        "tricky": "th"
      },
      {
        "id": "g4s2-u3-yum",
        "unitId": "g4s2-u3",
        "en": "yum",
        "zh": "极好的；妙的",
        "phonetic": "/jʌm/",
        "emoji": "🥕",
        "syllables": [
          "y",
          "um"
        ],
        "tricky": "u"
      },
      {
        "id": "g4s2-u3-animal",
        "unitId": "g4s2-u3",
        "en": "animal",
        "zh": "动物；动物的",
        "phonetic": "/ˈænɪm(ə)l/",
        "emoji": "🦁",
        "syllables": [
          "ani",
          "mal"
        ],
        "tricky": "a"
      },
      {
        "id": "g4s2-u3-those",
        "unitId": "g4s2-u3",
        "en": "those",
        "zh": "那些",
        "phonetic": "/ðoʊz/",
        "emoji": "🥕",
        "syllables": [
          "tho",
          "se"
        ],
        "tricky": "th"
      },
      {
        "id": "g4s2-u3-garden",
        "unitId": "g4s2-u3",
        "en": "garden",
        "zh": "花园",
        "phonetic": "/ˈɡɑːrdn/",
        "emoji": "🌸",
        "syllables": [
          "gard",
          "en"
        ],
        "tricky": "a"
      },
      {
        "id": "g4s2-u3-farm",
        "unitId": "g4s2-u3",
        "en": "farm",
        "zh": "农场；农家",
        "phonetic": "/fɑːrm/",
        "emoji": "🥕",
        "syllables": [
          "fa",
          "rm"
        ],
        "tricky": "a"
      },
      {
        "id": "g4s2-u3-goat",
        "unitId": "g4s2-u3",
        "en": "goat",
        "zh": "山羊；替罪羊",
        "phonetic": "/goʊt/",
        "emoji": "🥕",
        "syllables": [
          "go",
          "at"
        ],
        "tricky": "oa"
      },
      {
        "id": "g4s2-u3-eat",
        "unitId": "g4s2-u3",
        "en": "eat",
        "zh": "吃；喝",
        "phonetic": "/iːt/",
        "emoji": "🍽️",
        "syllables": [
          "e",
          "at"
        ],
        "tricky": "ea"
      },
      {
        "id": "g4s2-u3-clothes",
        "unitId": "g4s2-u3",
        "en": "clothes",
        "zh": "衣服",
        "phonetic": "/kloʊðz/",
        "emoji": "🥕",
        "syllables": [
          "cl",
          "ot",
          "hes"
        ],
        "tricky": "o"
      },
      {
        "id": "g4s2-u3-pants",
        "unitId": "g4s2-u3",
        "en": "pants",
        "zh": "裤子",
        "phonetic": "/pænts/",
        "emoji": "👟",
        "syllables": [
          "pan",
          "ts"
        ],
        "tricky": "a"
      },
      {
        "id": "g4s2-u3-hat",
        "unitId": "g4s2-u3",
        "en": "hat",
        "zh": "帽子",
        "phonetic": "/hæt/",
        "emoji": "🧢",
        "syllables": [
          "h",
          "at"
        ],
        "tricky": "a"
      },
      {
        "id": "g4s2-u3-dress",
        "unitId": "g4s2-u3",
        "en": "dress",
        "zh": "连衣裙；女装",
        "phonetic": "/dres/",
        "emoji": "👗",
        "syllables": [
          "dre",
          "ss"
        ],
        "tricky": "e"
      },
      {
        "id": "g4s2-u3-skirt",
        "unitId": "g4s2-u3",
        "en": "skirt",
        "zh": "短裙",
        "phonetic": "/skɜːrt/",
        "emoji": "👗",
        "syllables": [
          "ski",
          "rt"
        ],
        "tricky": "i"
      },
      {
        "id": "g4s2-u3-coat",
        "unitId": "g4s2-u3",
        "en": "coat",
        "zh": "外套；大衣",
        "phonetic": "/koʊt/",
        "emoji": "👕",
        "syllables": [
          "co",
          "at"
        ],
        "tricky": "oa"
      },
      {
        "id": "g4s2-u3-sweater",
        "unitId": "g4s2-u3",
        "en": "sweater",
        "zh": "毛线衣；运动衫",
        "phonetic": "/ˈswetər/",
        "emoji": "👕",
        "syllables": [
          "sw",
          "ea",
          "ter"
        ],
        "tricky": "ea"
      },
      {
        "id": "g4s2-u3-sock",
        "unitId": "g4s2-u3",
        "en": "sock",
        "zh": "重击；给……穿袜",
        "phonetic": "/sɑːk/",
        "emoji": "👟",
        "syllables": [
          "so",
          "ck"
        ],
        "tricky": "o"
      },
      {
        "id": "g4s2-u3-shorts",
        "unitId": "g4s2-u3",
        "en": "shorts",
        "zh": "短裤",
        "phonetic": "/ʃɔːrts/",
        "emoji": "👟",
        "syllables": [
          "sho",
          "rts"
        ],
        "tricky": "sh"
      }
    ]
  },
  {
    "id": "g4s2-u4",
    "edition": "pep",
    "grade": "g4s2",
    "gradeLabel": "四年级下册",
    "unitLabel": "Unit 4",
    "title": "百变小衣橱",
    "icon": "🧥",
    "themeColor": "#F368E0",
    "bossSkin": "boss_dj",
    "bossName": "DJ 墨水大魔王",
    "sticker": {
      "id": "st-g4s2-u4",
      "name": "穿搭小天才",
      "icon": "🧥",
      "desc": "攻克 四年级下册 Unit 4《百变小衣橱》解锁"
    },
    "words": [
      {
        "id": "g4s2-u4-jacket",
        "unitId": "g4s2-u4",
        "en": "jacket",
        "zh": "羽绒滑雪衫；西装短外套",
        "phonetic": "/ˈdʒækɪt/",
        "emoji": "👕",
        "syllables": [
          "jack",
          "et"
        ],
        "tricky": "a"
      },
      {
        "id": "g4s2-u4-shirt",
        "unitId": "g4s2-u4",
        "en": "shirt",
        "zh": "衬衫；汗衫",
        "phonetic": "/ʃɜːrt/",
        "emoji": "👕",
        "syllables": [
          "shi",
          "rt"
        ],
        "tricky": "sh"
      },
      {
        "id": "g4s2-u4-yours",
        "unitId": "g4s2-u4",
        "en": "yours",
        "zh": "你的；你们的",
        "phonetic": "/jərz/",
        "emoji": "🧥",
        "syllables": [
          "you",
          "rs"
        ],
        "tricky": "our"
      },
      {
        "id": "g4s2-u4-whose",
        "unitId": "g4s2-u4",
        "en": "whose",
        "zh": "谁的",
        "phonetic": "/huːz/",
        "emoji": "🧥",
        "syllables": [
          "who",
          "se"
        ],
        "tricky": "wh"
      },
      {
        "id": "g4s2-u4-mine",
        "unitId": "g4s2-u4",
        "en": "mine",
        "zh": "我的",
        "phonetic": "/maɪn/",
        "emoji": "🧥",
        "syllables": [
          "mi",
          "ne"
        ],
        "tricky": "i"
      },
      {
        "id": "g4s2-u4-pack",
        "unitId": "g4s2-u4",
        "en": "pack",
        "zh": "包装；一群",
        "phonetic": "/pæk/",
        "emoji": "🎒",
        "syllables": [
          "pa",
          "ck"
        ],
        "tricky": "a"
      },
      {
        "id": "g4s2-u4-wait",
        "unitId": "g4s2-u4",
        "en": "wait",
        "zh": "等待；等候",
        "phonetic": "/weɪt/",
        "emoji": "🧥",
        "syllables": [
          "wa",
          "it"
        ],
        "tricky": "ai"
      },
      {
        "id": "g4s2-u4-glove",
        "unitId": "g4s2-u4",
        "en": "glove",
        "zh": "手套",
        "phonetic": "/ɡlʌv/",
        "emoji": "🧣",
        "syllables": [
          "glo",
          "ve"
        ],
        "tricky": "o"
      },
      {
        "id": "g4s2-u4-scarf",
        "unitId": "g4s2-u4",
        "en": "scarf",
        "zh": "围巾；嵌接",
        "phonetic": "/skɑːrf/",
        "emoji": "🧣",
        "syllables": [
          "sca",
          "rf"
        ],
        "tricky": "a"
      },
      {
        "id": "g4s2-u4-umbrella",
        "unitId": "g4s2-u4",
        "en": "umbrella",
        "zh": "雨伞",
        "phonetic": "/ʌmˈbrelə/",
        "emoji": "☔",
        "syllables": [
          "um",
          "bre",
          "lla"
        ],
        "tricky": "u"
      },
      {
        "id": "g4s2-u4-sunglasses",
        "unitId": "g4s2-u4",
        "en": "sunglasses",
        "zh": "太阳镜；凸透镜",
        "phonetic": "/ˈsʌnɡlæsɪz/",
        "emoji": "🧥",
        "syllables": [
          "sung",
          "lass",
          "es"
        ],
        "tricky": "u"
      },
      {
        "id": "g4s2-u4-pretty",
        "unitId": "g4s2-u4",
        "en": "pretty",
        "zh": "漂亮的；相当",
        "phonetic": "/ˈprɪti/",
        "emoji": "🧥",
        "syllables": [
          "pre",
          "tty"
        ],
        "tricky": "e"
      },
      {
        "id": "g4s2-u4-expensive",
        "unitId": "g4s2-u4",
        "en": "expensive",
        "zh": "昂贵的；花钱的",
        "phonetic": "/ɪkˈspensɪv/",
        "emoji": "🧥",
        "syllables": [
          "exp",
          "ens",
          "ive"
        ],
        "tricky": "e"
      },
      {
        "id": "g4s2-u4-cheap",
        "unitId": "g4s2-u4",
        "en": "cheap",
        "zh": "便宜的；小气的",
        "phonetic": "/tʃiːp/",
        "emoji": "🧥",
        "syllables": [
          "che",
          "ap"
        ],
        "tricky": "ch"
      },
      {
        "id": "g4s2-u4-nice",
        "unitId": "g4s2-u4",
        "en": "nice",
        "zh": "精密的；美好的",
        "phonetic": "/naɪs/",
        "emoji": "🧥",
        "syllables": [
          "ni",
          "ce"
        ],
        "tricky": "i"
      },
      {
        "id": "g4s2-u4-try-on",
        "unitId": "g4s2-u4",
        "en": "try on",
        "zh": "试穿；搞恶作剧",
        "phonetic": "",
        "emoji": "🧥",
        "syllables": [
          "try",
          "on"
        ],
        "tricky": "o"
      },
      {
        "id": "g4s2-u4-size",
        "unitId": "g4s2-u4",
        "en": "size",
        "zh": "大小；尺寸",
        "phonetic": "/saɪz/",
        "emoji": "🧥",
        "syllables": [
          "si",
          "ze"
        ],
        "tricky": "i"
      },
      {
        "id": "g4s2-u4-of-course",
        "unitId": "g4s2-u4",
        "en": "of course",
        "zh": "当然",
        "phonetic": "",
        "emoji": "🧥",
        "syllables": [
          "of",
          "cou",
          "rse"
        ],
        "tricky": "o"
      },
      {
        "id": "g4s2-u4-too",
        "unitId": "g4s2-u4",
        "en": "too",
        "zh": "也；太",
        "phonetic": "/tuː/",
        "emoji": "🧥",
        "syllables": [
          "t",
          "oo"
        ],
        "tricky": "oo"
      },
      {
        "id": "g4s2-u4-just",
        "unitId": "g4s2-u4",
        "en": "just",
        "zh": "刚才；只是",
        "phonetic": "/dʒʌst/",
        "emoji": "🧥",
        "syllables": [
          "ju",
          "st"
        ],
        "tricky": "u"
      },
      {
        "id": "g4s2-u4-how-much",
        "unitId": "g4s2-u4",
        "en": "how much",
        "zh": "多少",
        "phonetic": "/haʊ mʌtʃ/",
        "emoji": "🧥",
        "syllables": [
          "how",
          "mu",
          "ch"
        ],
        "tricky": "ow"
      },
      {
        "id": "g4s2-u4-eighty",
        "unitId": "g4s2-u4",
        "en": "eighty",
        "zh": "八十",
        "phonetic": "/ˈeɪti/",
        "emoji": "🔢",
        "syllables": [
          "eigh",
          "ty"
        ],
        "tricky": "ei"
      },
      {
        "id": "g4s2-u4-dollar",
        "unitId": "g4s2-u4",
        "en": "dollar",
        "zh": "美元",
        "phonetic": "/ˈdɑːlər/",
        "emoji": "🧥",
        "syllables": [
          "doll",
          "ar"
        ],
        "tricky": "o"
      },
      {
        "id": "g4s2-u4-sale",
        "unitId": "g4s2-u4",
        "en": "sale",
        "zh": "销售；出售",
        "phonetic": "/seɪl/",
        "emoji": "🧥",
        "syllables": [
          "sa",
          "le"
        ],
        "tricky": "a"
      },
      {
        "id": "g4s2-u4-more",
        "unitId": "g4s2-u4",
        "en": "more",
        "zh": "更多的",
        "phonetic": "/mɔːr/",
        "emoji": "🧥",
        "syllables": [
          "mo",
          "re"
        ],
        "tricky": "o"
      },
      {
        "id": "g4s2-u4-us",
        "unitId": "g4s2-u4",
        "en": "us",
        "zh": "我们",
        "phonetic": "/əs/",
        "emoji": "🧥",
        "syllables": [
          "us"
        ],
        "tricky": "u"
      }
    ]
  },
  {
    "id": "g5s1-u1",
    "edition": "pep",
    "grade": "g5s1",
    "gradeLabel": "五年级上册",
    "unitLabel": "Unit 1",
    "title": "性格万花筒",
    "icon": "🌟",
    "themeColor": "#FF9F43",
    "bossSkin": "boss_octo",
    "bossName": "深海章鱼机甲王",
    "sticker": {
      "id": "st-g5s1-u1",
      "name": "识人小眼睛",
      "icon": "🌟",
      "desc": "攻克 五年级上册 Unit 1《性格万花筒》解锁"
    },
    "words": [
      {
        "id": "g5s1-u1-old",
        "unitId": "g5s1-u1",
        "en": "old",
        "zh": "老的；旧的",
        "phonetic": "/oʊld/",
        "emoji": "🌟",
        "syllables": [
          "o",
          "ld"
        ],
        "tricky": "o"
      },
      {
        "id": "g5s1-u1-young",
        "unitId": "g5s1-u1",
        "en": "young",
        "zh": "年轻的",
        "phonetic": "/jʌŋ/",
        "emoji": "🌟",
        "syllables": [
          "you",
          "ng"
        ],
        "tricky": "ou"
      },
      {
        "id": "g5s1-u1-funny",
        "unitId": "g5s1-u1",
        "en": "funny",
        "zh": "有趣的；滑稽的",
        "phonetic": "/ˈfʌni/",
        "emoji": "😄",
        "syllables": [
          "fun",
          "ny"
        ],
        "tricky": "u"
      },
      {
        "id": "g5s1-u1-kind",
        "unitId": "g5s1-u1",
        "en": "kind",
        "zh": "和蔼的；种类",
        "phonetic": "/kaɪnd/",
        "emoji": "🌟",
        "syllables": [
          "ki",
          "nd"
        ],
        "tricky": "i"
      },
      {
        "id": "g5s1-u1-strict",
        "unitId": "g5s1-u1",
        "en": "strict",
        "zh": "严格的；绝对的",
        "phonetic": "/strɪkt/",
        "emoji": "🌟",
        "syllables": [
          "str",
          "ict"
        ],
        "tricky": "i"
      },
      {
        "id": "g5s1-u1-polite",
        "unitId": "g5s1-u1",
        "en": "polite",
        "zh": "有礼貌的；客气的",
        "phonetic": "/pəˈlaɪt/",
        "emoji": "🌟",
        "syllables": [
          "po",
          "li",
          "te"
        ],
        "tricky": "o"
      },
      {
        "id": "g5s1-u1-hard-working",
        "unitId": "g5s1-u1",
        "en": "hard-working",
        "zh": "勤勉的；勤奋的",
        "phonetic": "/ˌhɑːrd ˈwɜːrkɪŋ/",
        "emoji": "🌟",
        "syllables": [
          "hard-working"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s1-u1-helpful",
        "unitId": "g5s1-u1",
        "en": "helpful",
        "zh": "有帮助的；有益的",
        "phonetic": "/ˈhelpfl/",
        "emoji": "🌟",
        "syllables": [
          "he",
          "lp",
          "ful"
        ],
        "tricky": "e"
      },
      {
        "id": "g5s1-u1-clever",
        "unitId": "g5s1-u1",
        "en": "clever",
        "zh": "聪明的；机灵的",
        "phonetic": "/ˈklevər/",
        "emoji": "🌟",
        "syllables": [
          "cle",
          "ver"
        ],
        "tricky": "e"
      },
      {
        "id": "g5s1-u1-shy",
        "unitId": "g5s1-u1",
        "en": "shy",
        "zh": "害羞的",
        "phonetic": "/ʃaɪ/",
        "emoji": "🌟",
        "syllables": [
          "s",
          "hy"
        ],
        "tricky": "sh"
      },
      {
        "id": "g5s1-u1-know",
        "unitId": "g5s1-u1",
        "en": "know",
        "zh": "知道；认识",
        "phonetic": "/noʊ/",
        "emoji": "🌟",
        "syllables": [
          "kn",
          "ow"
        ],
        "tricky": "ow"
      },
      {
        "id": "g5s1-u1-our",
        "unitId": "g5s1-u1",
        "en": "our",
        "zh": "我们的",
        "phonetic": "/ɑːr/",
        "emoji": "🌟",
        "syllables": [
          "o",
          "ur"
        ],
        "tricky": "our"
      },
      {
        "id": "g5s1-u1-ms",
        "unitId": "g5s1-u1",
        "en": "Ms",
        "zh": "存贮系统；主存储器",
        "phonetic": "/mɪz/",
        "emoji": "🌟",
        "syllables": [
          "Ms"
        ],
        "tricky": "M"
      },
      {
        "id": "g5s1-u1-will",
        "unitId": "g5s1-u1",
        "en": "will",
        "zh": "意志；决心",
        "phonetic": "/wɪl/",
        "emoji": "🌟",
        "syllables": [
          "wi",
          "ll"
        ],
        "tricky": "i"
      },
      {
        "id": "g5s1-u1-sometimes",
        "unitId": "g5s1-u1",
        "en": "sometimes",
        "zh": "有时；间或",
        "phonetic": "/ˈsʌmtaɪmz/",
        "emoji": "🌟",
        "syllables": [
          "so",
          "me",
          "times"
        ],
        "tricky": "o"
      },
      {
        "id": "g5s1-u1-robot",
        "unitId": "g5s1-u1",
        "en": "robot",
        "zh": "机器人",
        "phonetic": "/ˈroʊbɑːt/",
        "emoji": "🤖",
        "syllables": [
          "ro",
          "bot"
        ],
        "tricky": "o"
      },
      {
        "id": "g5s1-u1-him",
        "unitId": "g5s1-u1",
        "en": "him",
        "zh": "他",
        "phonetic": "/hɪm/",
        "emoji": "🌟",
        "syllables": [
          "h",
          "im"
        ],
        "tricky": "i"
      },
      {
        "id": "g5s1-u1-speak",
        "unitId": "g5s1-u1",
        "en": "speak",
        "zh": "说话；演讲",
        "phonetic": "/spiːk/",
        "emoji": "🌟",
        "syllables": [
          "spe",
          "ak"
        ],
        "tricky": "ea"
      },
      {
        "id": "g5s1-u1-finish",
        "unitId": "g5s1-u1",
        "en": "finish",
        "zh": "结束；完美",
        "phonetic": "/ˈfɪnɪʃ/",
        "emoji": "🌟",
        "syllables": [
          "fi",
          "nish"
        ],
        "tricky": "i"
      },
      {
        "id": "g5s1-u1-monday",
        "unitId": "g5s1-u1",
        "en": "Monday",
        "zh": "星期一",
        "phonetic": "/ˈmʌndeɪ/",
        "emoji": "📅",
        "syllables": [
          "Mond",
          "ay"
        ],
        "tricky": "o"
      },
      {
        "id": "g5s1-u1-tuesday",
        "unitId": "g5s1-u1",
        "en": "Tuesday",
        "zh": "星期二",
        "phonetic": "/ˈtuːzdeɪ/",
        "emoji": "📅",
        "syllables": [
          "Tu",
          "es",
          "day"
        ],
        "tricky": "ue"
      },
      {
        "id": "g5s1-u1-wednesday",
        "unitId": "g5s1-u1",
        "en": "Wednesday",
        "zh": "星期三",
        "phonetic": "/ˈwenzdeɪ/",
        "emoji": "📅",
        "syllables": [
          "Wedn",
          "esd",
          "ay"
        ],
        "tricky": "e"
      },
      {
        "id": "g5s1-u1-thursday",
        "unitId": "g5s1-u1",
        "en": "Thursday",
        "zh": "星期四",
        "phonetic": "/ˈθɜːrzdeɪ/",
        "emoji": "📅",
        "syllables": [
          "Th",
          "urs",
          "day"
        ],
        "tricky": "Th"
      }
    ]
  },
  {
    "id": "g5s1-u2",
    "edition": "pep",
    "grade": "g5s1",
    "gradeLabel": "五年级上册",
    "unitLabel": "Unit 2",
    "title": "周末乐翻天",
    "icon": "📅",
    "themeColor": "#54A0FF",
    "bossSkin": "boss_dino",
    "bossName": "积木暴龙霸王",
    "sticker": {
      "id": "st-g5s1-u2",
      "name": "时间小管家",
      "icon": "📅",
      "desc": "攻克 五年级上册 Unit 2《周末乐翻天》解锁"
    },
    "words": [
      {
        "id": "g5s1-u2-friday",
        "unitId": "g5s1-u2",
        "en": "Friday",
        "zh": "星期五",
        "phonetic": "/ˈfraɪdeɪ/",
        "emoji": "📅",
        "syllables": [
          "Fri",
          "day"
        ],
        "tricky": "i"
      },
      {
        "id": "g5s1-u2-saturday",
        "unitId": "g5s1-u2",
        "en": "Saturday",
        "zh": "星期六",
        "phonetic": "/ˈsætərdeɪ/",
        "emoji": "📅",
        "syllables": [
          "Sa",
          "turd",
          "ay"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s1-u2-sunday",
        "unitId": "g5s1-u2",
        "en": "Sunday",
        "zh": "星期日；礼拜日",
        "phonetic": "/ˈsʌndeɪ/",
        "emoji": "📅",
        "syllables": [
          "Sund",
          "ay"
        ],
        "tricky": "u"
      },
      {
        "id": "g5s1-u2-weekend",
        "unitId": "g5s1-u2",
        "en": "weekend",
        "zh": "周末",
        "phonetic": "/ˈwiːkend/",
        "emoji": "📅",
        "syllables": [
          "we",
          "ek",
          "end"
        ],
        "tricky": "ee"
      },
      {
        "id": "g5s1-u2-wash",
        "unitId": "g5s1-u2",
        "en": "wash",
        "zh": "洗涤；洗的衣服",
        "phonetic": "/wɑːʃ/",
        "emoji": "📅",
        "syllables": [
          "wa",
          "sh"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s1-u2-wash-my-clothes",
        "unitId": "g5s1-u2",
        "en": "wash my clothes",
        "zh": "洗衣服",
        "phonetic": "",
        "emoji": "📅",
        "syllables": [
          "wa",
          "sh",
          "my",
          "cl",
          "ot",
          "hes"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s1-u2-watch",
        "unitId": "g5s1-u2",
        "en": "watch",
        "zh": "手表；观看",
        "phonetic": "/wɑːtʃ/",
        "emoji": "⏰",
        "syllables": [
          "wat",
          "ch"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s1-u2-watch-tv",
        "unitId": "g5s1-u2",
        "en": "watch TV",
        "zh": "看电视",
        "phonetic": "",
        "emoji": "🎬",
        "syllables": [
          "wat",
          "ch",
          "TV"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s1-u2-do",
        "unitId": "g5s1-u2",
        "en": "do",
        "zh": "行；足够",
        "phonetic": "/duː/",
        "emoji": "📅",
        "syllables": [
          "do"
        ],
        "tricky": "o"
      },
      {
        "id": "g5s1-u2-do-homework",
        "unitId": "g5s1-u2",
        "en": "do homework",
        "zh": "做作业",
        "phonetic": "",
        "emoji": "🏫",
        "syllables": [
          "do",
          "ho",
          "me",
          "work"
        ],
        "tricky": "o"
      },
      {
        "id": "g5s1-u2-read",
        "unitId": "g5s1-u2",
        "en": "read",
        "zh": "阅读；读物",
        "phonetic": "/riːd/",
        "emoji": "📖",
        "syllables": [
          "re",
          "ad"
        ],
        "tricky": "ea"
      },
      {
        "id": "g5s1-u2-read-books",
        "unitId": "g5s1-u2",
        "en": "read books",
        "zh": "读书；看书",
        "phonetic": "",
        "emoji": "📖",
        "syllables": [
          "re",
          "ad",
          "boo",
          "ks"
        ],
        "tricky": "ea"
      },
      {
        "id": "g5s1-u2-play",
        "unitId": "g5s1-u2",
        "en": "play",
        "zh": "玩耍；戏剧",
        "phonetic": "/pleɪ/",
        "emoji": "📅",
        "syllables": [
          "pl",
          "ay"
        ],
        "tricky": "ay"
      },
      {
        "id": "g5s1-u2-play-football",
        "unitId": "g5s1-u2",
        "en": "play football",
        "zh": "踢足球",
        "phonetic": "",
        "emoji": "⚽",
        "syllables": [
          "pl",
          "ay",
          "fo",
          "otb",
          "all"
        ],
        "tricky": "ay"
      },
      {
        "id": "g5s1-u2-cooking",
        "unitId": "g5s1-u2",
        "en": "cooking",
        "zh": "做饭；烹饪",
        "phonetic": "/ˈkʊkɪŋ/",
        "emoji": "📅",
        "syllables": [
          "co",
          "ok",
          "ing"
        ],
        "tricky": "oo"
      },
      {
        "id": "g5s1-u2-often",
        "unitId": "g5s1-u2",
        "en": "often",
        "zh": "常常；时常",
        "phonetic": "/ˈɔːf(ə)n/",
        "emoji": "📅",
        "syllables": [
          "oft",
          "en"
        ],
        "tricky": "o"
      },
      {
        "id": "g5s1-u2-park",
        "unitId": "g5s1-u2",
        "en": "park",
        "zh": "公园；停放",
        "phonetic": "/pɑːrk/",
        "emoji": "📅",
        "syllables": [
          "pa",
          "rk"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s1-u2-tired",
        "unitId": "g5s1-u2",
        "en": "tired",
        "zh": "疲倦；对…腻烦",
        "phonetic": "/ˈtaɪərd/",
        "emoji": "📅",
        "syllables": [
          "ti",
          "red"
        ],
        "tricky": "i"
      },
      {
        "id": "g5s1-u2-sport",
        "unitId": "g5s1-u2",
        "en": "sport",
        "zh": "运动；游戏",
        "phonetic": "/spɔːrt/",
        "emoji": "⚽",
        "syllables": [
          "spo",
          "rt"
        ],
        "tricky": "o"
      },
      {
        "id": "g5s1-u2-play-sports",
        "unitId": "g5s1-u2",
        "en": "play sports",
        "zh": "做运动",
        "phonetic": "",
        "emoji": "📅",
        "syllables": [
          "pl",
          "ay",
          "spo",
          "rts"
        ],
        "tricky": "ay"
      },
      {
        "id": "g5s1-u2-should",
        "unitId": "g5s1-u2",
        "en": "should",
        "zh": "应该；就",
        "phonetic": "/ʃəd/",
        "emoji": "📅",
        "syllables": [
          "sho",
          "uld"
        ],
        "tricky": "sh"
      },
      {
        "id": "g5s1-u2-every",
        "unitId": "g5s1-u2",
        "en": "every",
        "zh": "每一的；每个的",
        "phonetic": "/ˈevri/",
        "emoji": "📅",
        "syllables": [
          "eve",
          "ry"
        ],
        "tricky": "e"
      }
    ]
  },
  {
    "id": "g5s1-u3",
    "edition": "pep",
    "grade": "g5s1",
    "gradeLabel": "五年级上册",
    "unitLabel": "Unit 3",
    "title": "美味能量站",
    "icon": "🍔",
    "themeColor": "#10AC84",
    "bossSkin": "boss_dj",
    "bossName": "DJ 墨水大魔王",
    "sticker": {
      "id": "st-g5s1-u3",
      "name": "健康美食家",
      "icon": "🍔",
      "desc": "攻克 五年级上册 Unit 3《美味能量站》解锁"
    },
    "words": [
      {
        "id": "g5s1-u3-day",
        "unitId": "g5s1-u3",
        "en": "day",
        "zh": "一天；时期",
        "phonetic": "/deɪ/",
        "emoji": "📅",
        "syllables": [
          "d",
          "ay"
        ],
        "tricky": "ay"
      },
      {
        "id": "g5s1-u3-schedule",
        "unitId": "g5s1-u3",
        "en": "schedule",
        "zh": "时间表；计划表",
        "phonetic": "/ˈskedʒuːl/",
        "emoji": "🍔",
        "syllables": [
          "sche",
          "du",
          "le"
        ],
        "tricky": "ch"
      },
      {
        "id": "g5s1-u3-sandwich",
        "unitId": "g5s1-u3",
        "en": "sandwich",
        "zh": "三明治",
        "phonetic": "/ˈsænwɪtʃ/",
        "emoji": "🍔",
        "syllables": [
          "sa",
          "ndw",
          "ich"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s1-u3-salad",
        "unitId": "g5s1-u3",
        "en": "salad",
        "zh": "沙拉",
        "phonetic": "/ˈsæləd/",
        "emoji": "🥗",
        "syllables": [
          "sa",
          "lad"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s1-u3-hamburger",
        "unitId": "g5s1-u3",
        "en": "hamburger",
        "zh": "汉堡包；火腿汉堡",
        "phonetic": "/ˈhæmbɜːrɡər/",
        "emoji": "🍔",
        "syllables": [
          "hamb",
          "urg",
          "er"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s1-u3-ice-cream",
        "unitId": "g5s1-u3",
        "en": "ice cream",
        "zh": "冰淇淋",
        "phonetic": "/ˈaɪs kriːm/",
        "emoji": "🍨",
        "syllables": [
          "ice",
          "cre",
          "am"
        ],
        "tricky": "i"
      },
      {
        "id": "g5s1-u3-tea",
        "unitId": "g5s1-u3",
        "en": "tea",
        "zh": "茶",
        "phonetic": "/tiː/",
        "emoji": "🧃",
        "syllables": [
          "t",
          "ea"
        ],
        "tricky": "ea"
      },
      {
        "id": "g5s1-u3-fresh",
        "unitId": "g5s1-u3",
        "en": "fresh",
        "zh": "开始；新生",
        "phonetic": "/freʃ/",
        "emoji": "🍔",
        "syllables": [
          "fre",
          "sh"
        ],
        "tricky": "e"
      },
      {
        "id": "g5s1-u3-healthy",
        "unitId": "g5s1-u3",
        "en": "healthy",
        "zh": "健康的",
        "phonetic": "/ˈhelθi/",
        "emoji": "🍔",
        "syllables": [
          "he",
          "al",
          "thy"
        ],
        "tricky": "ea"
      },
      {
        "id": "g5s1-u3-delicious",
        "unitId": "g5s1-u3",
        "en": "delicious",
        "zh": "美味的；可口的",
        "phonetic": "/dɪˈlɪʃəs/",
        "emoji": "🍔",
        "syllables": [
          "de",
          "li",
          "cious"
        ],
        "tricky": "e"
      },
      {
        "id": "g5s1-u3-hot",
        "unitId": "g5s1-u3",
        "en": "hot",
        "zh": "热的；辣的",
        "phonetic": "/hɑːt/",
        "emoji": "☀️",
        "syllables": [
          "h",
          "ot"
        ],
        "tricky": "o"
      },
      {
        "id": "g5s1-u3-sweet",
        "unitId": "g5s1-u3",
        "en": "sweet",
        "zh": "糖果；乐趣",
        "phonetic": "/swiːt/",
        "emoji": "🍬",
        "syllables": [
          "swe",
          "et"
        ],
        "tricky": "ee"
      },
      {
        "id": "g5s1-u3-drink",
        "unitId": "g5s1-u3",
        "en": "drink",
        "zh": "酒；饮料",
        "phonetic": "/drɪŋk/",
        "emoji": "🧃",
        "syllables": [
          "dri",
          "nk"
        ],
        "tricky": "i"
      },
      {
        "id": "g5s1-u3-thirsty",
        "unitId": "g5s1-u3",
        "en": "thirsty",
        "zh": "口渴的；口干的",
        "phonetic": "/ˈθɜːrsti/",
        "emoji": "🍔",
        "syllables": [
          "th",
          "ir",
          "sty"
        ],
        "tricky": "th"
      },
      {
        "id": "g5s1-u3-favourite",
        "unitId": "g5s1-u3",
        "en": "favourite",
        "zh": "最喜欢的",
        "phonetic": "/ˈfeɪvərɪt/",
        "emoji": "🍔",
        "syllables": [
          "fa",
          "vou",
          "rite"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s1-u3-food",
        "unitId": "g5s1-u3",
        "en": "food",
        "zh": "食物；养料",
        "phonetic": "/fuːd/",
        "emoji": "🍽️",
        "syllables": [
          "fo",
          "od"
        ],
        "tricky": "oo"
      },
      {
        "id": "g5s1-u3-dear",
        "unitId": "g5s1-u3",
        "en": "Dear",
        "zh": "亲爱的",
        "phonetic": "/dɪr/",
        "emoji": "🍔",
        "syllables": [
          "De",
          "ar"
        ],
        "tricky": "ear"
      },
      {
        "id": "g5s1-u3-onion",
        "unitId": "g5s1-u3",
        "en": "onion",
        "zh": "洋葱；洋葱头",
        "phonetic": "/ˈʌnjən/",
        "emoji": "🍔",
        "syllables": [
          "oni",
          "on"
        ],
        "tricky": "o"
      },
      {
        "id": "g5s1-u3-sing",
        "unitId": "g5s1-u3",
        "en": "sing",
        "zh": "演唱；鸣声",
        "phonetic": "/sɪŋ/",
        "emoji": "🎵",
        "syllables": [
          "si",
          "ng"
        ],
        "tricky": "i"
      },
      {
        "id": "g5s1-u3-song",
        "unitId": "g5s1-u3",
        "en": "song",
        "zh": "歌曲；歌唱",
        "phonetic": "/sɔŋ/",
        "emoji": "🎵",
        "syllables": [
          "so",
          "ng"
        ],
        "tricky": "o"
      },
      {
        "id": "g5s1-u3-sing-english-songs",
        "unitId": "g5s1-u3",
        "en": "sing English songs",
        "zh": "唱英文歌",
        "phonetic": "",
        "emoji": "🎵",
        "syllables": [
          "si",
          "ng",
          "En",
          "gl",
          "ish",
          "son",
          "gs"
        ],
        "tricky": "i"
      },
      {
        "id": "g5s1-u3-play-the-pipa",
        "unitId": "g5s1-u3",
        "en": "play the pipa",
        "zh": "弹琵琶",
        "phonetic": "",
        "emoji": "🎵",
        "syllables": [
          "pl",
          "ay",
          "the",
          "pi",
          "pa"
        ],
        "tricky": "ay"
      }
    ]
  },
  {
    "id": "g5s1-u4",
    "edition": "pep",
    "grade": "g5s1",
    "gradeLabel": "五年级上册",
    "unitLabel": "Unit 4",
    "title": "才艺大舞台",
    "icon": "🎨",
    "themeColor": "#FF6B6B",
    "bossSkin": "boss_octo",
    "bossName": "深海章鱼机甲王",
    "sticker": {
      "id": "st-g5s1-u4",
      "name": "才艺小明星",
      "icon": "🎨",
      "desc": "攻克 五年级上册 Unit 4《才艺大舞台》解锁"
    },
    "words": [
      {
        "id": "g5s1-u4-kung-fu",
        "unitId": "g5s1-u4",
        "en": "kung fu",
        "zh": "功夫",
        "phonetic": "/ˌkʌŋ ˈfuː/",
        "emoji": "🎨",
        "syllables": [
          "ku",
          "ng",
          "fu"
        ],
        "tricky": "u"
      },
      {
        "id": "g5s1-u4-do-kung-fu",
        "unitId": "g5s1-u4",
        "en": "do kung fu",
        "zh": "练功夫",
        "phonetic": "",
        "emoji": "🎨",
        "syllables": [
          "do",
          "ku",
          "ng",
          "fu"
        ],
        "tricky": "o"
      },
      {
        "id": "g5s1-u4-dance",
        "unitId": "g5s1-u4",
        "en": "dance",
        "zh": "舞蹈；舞会",
        "phonetic": "/dæns/",
        "emoji": "🎨",
        "syllables": [
          "dan",
          "ce"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s1-u4-draw",
        "unitId": "g5s1-u4",
        "en": "draw",
        "zh": "平局；抽签",
        "phonetic": "/drɔː/",
        "emoji": "✏️",
        "syllables": [
          "dr",
          "aw"
        ],
        "tricky": "aw"
      },
      {
        "id": "g5s1-u4-cartoon",
        "unitId": "g5s1-u4",
        "en": "cartoon",
        "zh": "卡通片；动画片",
        "phonetic": "/kɑːrˈtuːn/",
        "emoji": "🎨",
        "syllables": [
          "ca",
          "rt",
          "oon"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s1-u4-draw-cartoons",
        "unitId": "g5s1-u4",
        "en": "draw cartoons",
        "zh": "画漫画",
        "phonetic": "",
        "emoji": "✏️",
        "syllables": [
          "dr",
          "aw",
          "ca",
          "rto",
          "ons"
        ],
        "tricky": "aw"
      },
      {
        "id": "g5s1-u4-cook",
        "unitId": "g5s1-u4",
        "en": "cook",
        "zh": "厨师；厨子",
        "phonetic": "/kʊk/",
        "emoji": "🍳",
        "syllables": [
          "co",
          "ok"
        ],
        "tricky": "oo"
      },
      {
        "id": "g5s1-u4-swim",
        "unitId": "g5s1-u4",
        "en": "swim",
        "zh": "游泳；漂浮",
        "phonetic": "/swɪm/",
        "emoji": "⚽",
        "syllables": [
          "sw",
          "im"
        ],
        "tricky": "i"
      },
      {
        "id": "g5s1-u4-play-basketball",
        "unitId": "g5s1-u4",
        "en": "play basketball",
        "zh": "打篮球",
        "phonetic": "",
        "emoji": "⚽",
        "syllables": [
          "pl",
          "ay",
          "bask",
          "etb",
          "all"
        ],
        "tricky": "ay"
      },
      {
        "id": "g5s1-u4-ping-pong",
        "unitId": "g5s1-u4",
        "en": "ping-pong",
        "zh": "乒乓球",
        "phonetic": "/ˈpɪŋ pɑːŋ/",
        "emoji": "🎨",
        "syllables": [
          "ping-pong"
        ],
        "tricky": "i"
      },
      {
        "id": "g5s1-u4-play-ping-pong",
        "unitId": "g5s1-u4",
        "en": "play ping-pong",
        "zh": "打乒乓球",
        "phonetic": "",
        "emoji": "🎨",
        "syllables": [
          "pl",
          "ay",
          "ping-pong"
        ],
        "tricky": "ay"
      },
      {
        "id": "g5s1-u4-speak-english",
        "unitId": "g5s1-u4",
        "en": "speak English",
        "zh": "说英语；讲英语",
        "phonetic": "",
        "emoji": "🎨",
        "syllables": [
          "spe",
          "ak",
          "En",
          "gl",
          "ish"
        ],
        "tricky": "ea"
      },
      {
        "id": "g5s1-u4-we-ll",
        "unitId": "g5s1-u4",
        "en": "we'll",
        "zh": "我们将",
        "phonetic": "",
        "emoji": "🎨",
        "syllables": [
          "we'll"
        ],
        "tricky": "e"
      },
      {
        "id": "g5s1-u4-we-will",
        "unitId": "g5s1-u4",
        "en": "we will",
        "zh": "我们将要",
        "phonetic": "",
        "emoji": "🎨",
        "syllables": [
          "we",
          "wi",
          "ll"
        ],
        "tricky": "e"
      },
      {
        "id": "g5s1-u4-party",
        "unitId": "g5s1-u4",
        "en": "party",
        "zh": "政党；党派",
        "phonetic": "/ˈpɑːrti/",
        "emoji": "🎉",
        "syllables": [
          "par",
          "ty"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s1-u4-next",
        "unitId": "g5s1-u4",
        "en": "next",
        "zh": "然后；下次",
        "phonetic": "/nekst/",
        "emoji": "🎨",
        "syllables": [
          "ne",
          "xt"
        ],
        "tricky": "e"
      },
      {
        "id": "g5s1-u4-wonderful",
        "unitId": "g5s1-u4",
        "en": "wonderful",
        "zh": "极好的；精彩的",
        "phonetic": "/ˈwʌndərf(ə)l/",
        "emoji": "🎨",
        "syllables": [
          "wond",
          "erf",
          "ul"
        ],
        "tricky": "o"
      },
      {
        "id": "g5s1-u4-learn",
        "unitId": "g5s1-u4",
        "en": "learn",
        "zh": "学习；得知",
        "phonetic": "/lɜːrn/",
        "emoji": "🎨",
        "syllables": [
          "lea",
          "rn"
        ],
        "tricky": "ear"
      },
      {
        "id": "g5s1-u4-any",
        "unitId": "g5s1-u4",
        "en": "any",
        "zh": "任何的；所有的",
        "phonetic": "/ˈeni/",
        "emoji": "🎨",
        "syllables": [
          "a",
          "ny"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s1-u4-problem",
        "unitId": "g5s1-u4",
        "en": "problem",
        "zh": "难题；引起麻烦的人",
        "phonetic": "/ˈprɑːbləm/",
        "emoji": "🎨",
        "syllables": [
          "pr",
          "ob",
          "lem"
        ],
        "tricky": "o"
      },
      {
        "id": "g5s1-u4-no-problem",
        "unitId": "g5s1-u4",
        "en": "no problem",
        "zh": "没问题",
        "phonetic": "",
        "emoji": "🎨",
        "syllables": [
          "no",
          "pr",
          "ob",
          "lem"
        ],
        "tricky": "o"
      },
      {
        "id": "g5s1-u4-want",
        "unitId": "g5s1-u4",
        "en": "want",
        "zh": "需要；缺乏",
        "phonetic": "/wɑːnt/",
        "emoji": "🎨",
        "syllables": [
          "wa",
          "nt"
        ],
        "tricky": "a"
      }
    ]
  },
  {
    "id": "g5s1-u5",
    "edition": "pep",
    "grade": "g5s1",
    "gradeLabel": "五年级上册",
    "unitLabel": "Unit 5",
    "title": "我的小房间",
    "icon": "🚲",
    "themeColor": "#A55EEA",
    "bossSkin": "boss_dino",
    "bossName": "积木暴龙霸王",
    "sticker": {
      "id": "st-g5s1-u5",
      "name": "房间设计师",
      "icon": "🚲",
      "desc": "攻克 五年级上册 Unit 5《我的小房间》解锁"
    },
    "words": [
      {
        "id": "g5s1-u5-send",
        "unitId": "g5s1-u5",
        "en": "send",
        "zh": "发送；寄",
        "phonetic": "/send/",
        "emoji": "🚲",
        "syllables": [
          "se",
          "nd"
        ],
        "tricky": "e"
      },
      {
        "id": "g5s1-u5-email",
        "unitId": "g5s1-u5",
        "en": "email",
        "zh": "电子邮件",
        "phonetic": "/ˈiːmeɪl/",
        "emoji": "💻",
        "syllables": [
          "ema",
          "il"
        ],
        "tricky": "e"
      },
      {
        "id": "g5s1-u5-at",
        "unitId": "g5s1-u5",
        "en": "at",
        "zh": "在(某处/某时)",
        "phonetic": "/ət/",
        "emoji": "🚲",
        "syllables": [
          "at"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s1-u5-clock",
        "unitId": "g5s1-u5",
        "en": "clock",
        "zh": "时钟；计时器",
        "phonetic": "/klɑːk/",
        "emoji": "⏰",
        "syllables": [
          "clo",
          "ck"
        ],
        "tricky": "o"
      },
      {
        "id": "g5s1-u5-plant",
        "unitId": "g5s1-u5",
        "en": "plant",
        "zh": "植物；种植",
        "phonetic": "/plænt/",
        "emoji": "🌸",
        "syllables": [
          "pla",
          "nt"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s1-u5-bottle",
        "unitId": "g5s1-u5",
        "en": "bottle",
        "zh": "瓶子；一瓶的容量",
        "phonetic": "/ˈbɑːtl/",
        "emoji": "🚲",
        "syllables": [
          "bott",
          "le"
        ],
        "tricky": "o"
      },
      {
        "id": "g5s1-u5-water-bottle",
        "unitId": "g5s1-u5",
        "en": "water bottle",
        "zh": "水瓶",
        "phonetic": "",
        "emoji": "🧃",
        "syllables": [
          "wa",
          "ter",
          "bott",
          "le"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s1-u5-bike",
        "unitId": "g5s1-u5",
        "en": "bike",
        "zh": "自行车；脚踏车",
        "phonetic": "/baɪk/",
        "emoji": "🚲",
        "syllables": [
          "bi",
          "ke"
        ],
        "tricky": "i"
      },
      {
        "id": "g5s1-u5-photo",
        "unitId": "g5s1-u5",
        "en": "photo",
        "zh": "照片",
        "phonetic": "/ˈfoʊtoʊ/",
        "emoji": "🎬",
        "syllables": [
          "pho",
          "to"
        ],
        "tricky": "ph"
      },
      {
        "id": "g5s1-u5-front",
        "unitId": "g5s1-u5",
        "en": "front",
        "zh": "前面",
        "phonetic": "/frʌnt/",
        "emoji": "🚲",
        "syllables": [
          "fro",
          "nt"
        ],
        "tricky": "o"
      },
      {
        "id": "g5s1-u5-in-front-of",
        "unitId": "g5s1-u5",
        "en": "in front of",
        "zh": "在…的前面",
        "phonetic": "/ɪn frʌnt ʌv/",
        "emoji": "🚲",
        "syllables": [
          "in",
          "fro",
          "nt",
          "of"
        ],
        "tricky": "i"
      },
      {
        "id": "g5s1-u5-between",
        "unitId": "g5s1-u5",
        "en": "between",
        "zh": "在……之间",
        "phonetic": "/bɪˈtwiːn/",
        "emoji": "🚲",
        "syllables": [
          "be",
          "tw",
          "een"
        ],
        "tricky": "e"
      },
      {
        "id": "g5s1-u5-above",
        "unitId": "g5s1-u5",
        "en": "above",
        "zh": "超过；在……上面",
        "phonetic": "/əˈbʌv/",
        "emoji": "🚲",
        "syllables": [
          "abo",
          "ve"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s1-u5-beside",
        "unitId": "g5s1-u5",
        "en": "beside",
        "zh": "在……旁边",
        "phonetic": "/bɪˈsaɪd/",
        "emoji": "🚲",
        "syllables": [
          "be",
          "si",
          "de"
        ],
        "tricky": "e"
      },
      {
        "id": "g5s1-u5-behind",
        "unitId": "g5s1-u5",
        "en": "behind",
        "zh": "在……后面",
        "phonetic": "/bɪˈhaɪnd/",
        "emoji": "🚲",
        "syllables": [
          "be",
          "hind"
        ],
        "tricky": "e"
      },
      {
        "id": "g5s1-u5-there",
        "unitId": "g5s1-u5",
        "en": "there",
        "zh": "那里",
        "phonetic": "/ðer/",
        "emoji": "🚲",
        "syllables": [
          "the",
          "re"
        ],
        "tricky": "th"
      },
      {
        "id": "g5s1-u5-grandparent",
        "unitId": "g5s1-u5",
        "en": "grandparent",
        "zh": "祖父母；祖父或祖母",
        "phonetic": "/ˈɡrænperənt/",
        "emoji": "🚲",
        "syllables": [
          "grand",
          "pa",
          "rent"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s1-u5-their",
        "unitId": "g5s1-u5",
        "en": "their",
        "zh": "他们的",
        "phonetic": "/ðer/",
        "emoji": "🚲",
        "syllables": [
          "the",
          "ir"
        ],
        "tricky": "th"
      },
      {
        "id": "g5s1-u5-house",
        "unitId": "g5s1-u5",
        "en": "house",
        "zh": "住宅；家庭",
        "phonetic": "/haʊs/",
        "emoji": "🚲",
        "syllables": [
          "hou",
          "se"
        ],
        "tricky": "ou"
      },
      {
        "id": "g5s1-u5-lot",
        "unitId": "g5s1-u5",
        "en": "lot",
        "zh": "份额；许多",
        "phonetic": "/lɑːt/",
        "emoji": "🚲",
        "syllables": [
          "l",
          "ot"
        ],
        "tricky": "o"
      },
      {
        "id": "g5s1-u5-lots-of",
        "unitId": "g5s1-u5",
        "en": "lots of",
        "zh": "许多；很多",
        "phonetic": "",
        "emoji": "🚲",
        "syllables": [
          "lo",
          "ts",
          "of"
        ],
        "tricky": "o"
      },
      {
        "id": "g5s1-u5-flower",
        "unitId": "g5s1-u5",
        "en": "flower",
        "zh": "花",
        "phonetic": "/ˈflaʊər/",
        "emoji": "🌸",
        "syllables": [
          "flo",
          "wer"
        ],
        "tricky": "ow"
      }
    ]
  },
  {
    "id": "g5s1-u6",
    "edition": "pep",
    "grade": "g5s1",
    "gradeLabel": "五年级上册",
    "unitLabel": "Unit 6",
    "title": "自然大冒险",
    "icon": "🏔️",
    "themeColor": "#00D2D3",
    "bossSkin": "boss_dj",
    "bossName": "DJ 墨水大魔王",
    "sticker": {
      "id": "st-g5s1-u6",
      "name": "自然探险家",
      "icon": "🏔️",
      "desc": "攻克 五年级上册 Unit 6《自然大冒险》解锁"
    },
    "words": [
      {
        "id": "g5s1-u6-move",
        "unitId": "g5s1-u6",
        "en": "move",
        "zh": "移动；步骤",
        "phonetic": "/muːv/",
        "emoji": "🏔️",
        "syllables": [
          "mo",
          "ve"
        ],
        "tricky": "o"
      },
      {
        "id": "g5s1-u6-dirty",
        "unitId": "g5s1-u6",
        "en": "dirty",
        "zh": "脏的",
        "phonetic": "/ˈdɜːrti/",
        "emoji": "🏔️",
        "syllables": [
          "dir",
          "ty"
        ],
        "tricky": "i"
      },
      {
        "id": "g5s1-u6-everywhere",
        "unitId": "g5s1-u6",
        "en": "everywhere",
        "zh": "到处",
        "phonetic": "/ˈevriwer/",
        "emoji": "🏔️",
        "syllables": [
          "eve",
          "rywh",
          "ere"
        ],
        "tricky": "e"
      },
      {
        "id": "g5s1-u6-mouse",
        "unitId": "g5s1-u6",
        "en": "mouse",
        "zh": "老鼠；鼠标",
        "phonetic": "/maʊs/",
        "emoji": "🐭",
        "syllables": [
          "mou",
          "se"
        ],
        "tricky": "ou"
      },
      {
        "id": "g5s1-u6-live",
        "unitId": "g5s1-u6",
        "en": "live",
        "zh": "居住；生活",
        "phonetic": "/lɪv/",
        "emoji": "🏔️",
        "syllables": [
          "li",
          "ve"
        ],
        "tricky": "i"
      },
      {
        "id": "g5s1-u6-nature",
        "unitId": "g5s1-u6",
        "en": "nature",
        "zh": "大自然",
        "phonetic": "/ˈneɪtʃər/",
        "emoji": "🏔️",
        "syllables": [
          "na",
          "tu",
          "re"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s1-u6-forest",
        "unitId": "g5s1-u6",
        "en": "forest",
        "zh": "森林",
        "phonetic": "/ˈfɔːrɪst/",
        "emoji": "🌸",
        "syllables": [
          "fo",
          "rest"
        ],
        "tricky": "o"
      },
      {
        "id": "g5s1-u6-river",
        "unitId": "g5s1-u6",
        "en": "river",
        "zh": "河流",
        "phonetic": "/ˈrɪvər/",
        "emoji": "🏝️",
        "syllables": [
          "ri",
          "ver"
        ],
        "tricky": "i"
      },
      {
        "id": "g5s1-u6-lake",
        "unitId": "g5s1-u6",
        "en": "lake",
        "zh": "湖",
        "phonetic": "/leɪk/",
        "emoji": "🏝️",
        "syllables": [
          "la",
          "ke"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s1-u6-mountain",
        "unitId": "g5s1-u6",
        "en": "mountain",
        "zh": "高山",
        "phonetic": "/ˈmaʊntn/",
        "emoji": "⛺",
        "syllables": [
          "mo",
          "unt",
          "ain"
        ],
        "tricky": "ou"
      },
      {
        "id": "g5s1-u6-hill",
        "unitId": "g5s1-u6",
        "en": "hill",
        "zh": "小山；丘陵",
        "phonetic": "/hɪl/",
        "emoji": "⛺",
        "syllables": [
          "hi",
          "ll"
        ],
        "tricky": "i"
      },
      {
        "id": "g5s1-u6-tree",
        "unitId": "g5s1-u6",
        "en": "tree",
        "zh": "树；木料",
        "phonetic": "/triː/",
        "emoji": "🌸",
        "syllables": [
          "tr",
          "ee"
        ],
        "tricky": "ee"
      },
      {
        "id": "g5s1-u6-bridge",
        "unitId": "g5s1-u6",
        "en": "bridge",
        "zh": "桥；桥牌",
        "phonetic": "/brɪdʒ/",
        "emoji": "🏔️",
        "syllables": [
          "bri",
          "dge"
        ],
        "tricky": "i"
      },
      {
        "id": "g5s1-u6-building",
        "unitId": "g5s1-u6",
        "en": "building",
        "zh": "建筑；建筑物",
        "phonetic": "/ˈbɪldɪŋ/",
        "emoji": "🏰",
        "syllables": [
          "bu",
          "ild",
          "ing"
        ],
        "tricky": "ui"
      },
      {
        "id": "g5s1-u6-village",
        "unitId": "g5s1-u6",
        "en": "village",
        "zh": "村庄；村民",
        "phonetic": "/ˈvɪlɪdʒ/",
        "emoji": "🏔️",
        "syllables": [
          "vill",
          "a",
          "ge"
        ],
        "tricky": "i"
      },
      {
        "id": "g5s1-u6-house",
        "unitId": "g5s1-u6",
        "en": "house",
        "zh": "住宅；家庭",
        "phonetic": "/haʊs/",
        "emoji": "🏔️",
        "syllables": [
          "hou",
          "se"
        ],
        "tricky": "ou"
      },
      {
        "id": "g5s1-u6-boating",
        "unitId": "g5s1-u6",
        "en": "boating",
        "zh": "划船",
        "phonetic": "/ˈboʊtɪŋ/",
        "emoji": "🏔️",
        "syllables": [
          "bo",
          "at",
          "ing"
        ],
        "tricky": "oa"
      },
      {
        "id": "g5s1-u6-go-boating",
        "unitId": "g5s1-u6",
        "en": "go boating",
        "zh": "乘船〔尤指划船〕游玩",
        "phonetic": "",
        "emoji": "🏃",
        "syllables": [
          "go",
          "bo",
          "at",
          "ing"
        ],
        "tricky": "o"
      },
      {
        "id": "g5s1-u6-aren-t",
        "unitId": "g5s1-u6",
        "en": "aren't",
        "zh": "不是",
        "phonetic": "",
        "emoji": "🏔️",
        "syllables": [
          "aren't"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s1-u6-are-not",
        "unitId": "g5s1-u6",
        "en": "are not",
        "zh": "不是",
        "phonetic": "",
        "emoji": "🏔️",
        "syllables": [
          "are",
          "not"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s1-u6-rabbit",
        "unitId": "g5s1-u6",
        "en": "rabbit",
        "zh": "兔子；野兔",
        "phonetic": "/ˈræbɪt/",
        "emoji": "🐰",
        "syllables": [
          "rabb",
          "it"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s1-u6-high",
        "unitId": "g5s1-u6",
        "en": "high",
        "zh": "高水平；天空",
        "phonetic": "/haɪ/",
        "emoji": "🏔️",
        "syllables": [
          "hi",
          "gh"
        ],
        "tricky": "igh"
      }
    ]
  },
  {
    "id": "g5s2-u1",
    "edition": "pep",
    "grade": "g5s2",
    "gradeLabel": "五年级下册",
    "unitLabel": "Unit 1",
    "title": "每日好习惯",
    "icon": "⏰",
    "themeColor": "#FF9FF3",
    "bossSkin": "boss_octo",
    "bossName": "深海章鱼机甲王",
    "sticker": {
      "id": "st-g5s2-u1",
      "name": "自律小标兵",
      "icon": "⏰",
      "desc": "攻克 五年级下册 Unit 1《每日好习惯》解锁"
    },
    "words": [
      {
        "id": "g5s2-u1-eat-breakfast",
        "unitId": "g5s2-u1",
        "en": "eat breakfast",
        "zh": "吃早饭",
        "phonetic": "/iːt ˈbrekfəst/",
        "emoji": "🍽️",
        "syllables": [
          "eat",
          "bre",
          "akf",
          "ast"
        ],
        "tricky": "ea"
      },
      {
        "id": "g5s2-u1-have-class",
        "unitId": "g5s2-u1",
        "en": "have ... class",
        "zh": "上课",
        "phonetic": "",
        "emoji": "🏫",
        "syllables": [
          "ha",
          "ve",
          "cla",
          "ss"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s2-u1-play-sports",
        "unitId": "g5s2-u1",
        "en": "play sports",
        "zh": "做运动",
        "phonetic": "",
        "emoji": "⏰",
        "syllables": [
          "pl",
          "ay",
          "spo",
          "rts"
        ],
        "tricky": "ay"
      },
      {
        "id": "g5s2-u1-exercise",
        "unitId": "g5s2-u1",
        "en": "exercise",
        "zh": "锻炼；练习",
        "phonetic": "/ˈeksərsaɪz/",
        "emoji": "⏰",
        "syllables": [
          "exerc",
          "i",
          "se"
        ],
        "tricky": "e"
      },
      {
        "id": "g5s2-u1-do-morning-exercises",
        "unitId": "g5s2-u1",
        "en": "do morning exercises",
        "zh": "做早操",
        "phonetic": "",
        "emoji": "⏰",
        "syllables": [
          "do",
          "mo",
          "rn",
          "ing",
          "exerc",
          "i",
          "ses"
        ],
        "tricky": "o"
      },
      {
        "id": "g5s2-u1-eat-dinner",
        "unitId": "g5s2-u1",
        "en": "eat dinner",
        "zh": "吃晚饭",
        "phonetic": "",
        "emoji": "🍽️",
        "syllables": [
          "eat",
          "dinn",
          "er"
        ],
        "tricky": "ea"
      },
      {
        "id": "g5s2-u1-clean-my-room",
        "unitId": "g5s2-u1",
        "en": "clean my room",
        "zh": "打扫我的房间",
        "phonetic": "",
        "emoji": "⏰",
        "syllables": [
          "cle",
          "an",
          "my",
          "ro",
          "om"
        ],
        "tricky": "ea"
      },
      {
        "id": "g5s2-u1-go-for-a-walk",
        "unitId": "g5s2-u1",
        "en": "go for a walk",
        "zh": "去散步",
        "phonetic": "",
        "emoji": "🏃",
        "syllables": [
          "go",
          "for",
          "a",
          "wa",
          "lk"
        ],
        "tricky": "o"
      },
      {
        "id": "g5s2-u1-go-shopping",
        "unitId": "g5s2-u1",
        "en": "go shopping",
        "zh": "去购物",
        "phonetic": "",
        "emoji": "🏃",
        "syllables": [
          "go",
          "sh",
          "opp",
          "ing"
        ],
        "tricky": "o"
      },
      {
        "id": "g5s2-u1-take",
        "unitId": "g5s2-u1",
        "en": "take",
        "zh": "拿；获得",
        "phonetic": "/teɪk/",
        "emoji": "⏰",
        "syllables": [
          "ta",
          "ke"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s2-u1-dancing",
        "unitId": "g5s2-u1",
        "en": "dancing",
        "zh": "跳舞；舞蹈",
        "phonetic": "/ˈdænsɪŋ/",
        "emoji": "⏰",
        "syllables": [
          "da",
          "nc",
          "ing"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s2-u1-take-a-dancing-class",
        "unitId": "g5s2-u1",
        "en": "take a dancing class",
        "zh": "上舞蹈课",
        "phonetic": "",
        "emoji": "🏫",
        "syllables": [
          "ta",
          "ke",
          "a",
          "da",
          "nc",
          "ing",
          "cla",
          "ss"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s2-u1-when",
        "unitId": "g5s2-u1",
        "en": "when",
        "zh": "考虑到；既然",
        "phonetic": "/wen/",
        "emoji": "⏰",
        "syllables": [
          "wh",
          "en"
        ],
        "tricky": "wh"
      },
      {
        "id": "g5s2-u1-after",
        "unitId": "g5s2-u1",
        "en": "after",
        "zh": "在……之后",
        "phonetic": "/ˈæftər/",
        "emoji": "⏰",
        "syllables": [
          "aft",
          "er"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s2-u1-start",
        "unitId": "g5s2-u1",
        "en": "start",
        "zh": "开始；起点",
        "phonetic": "/stɑːrt/",
        "emoji": "⏰",
        "syllables": [
          "sta",
          "rt"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s2-u1-usually",
        "unitId": "g5s2-u1",
        "en": "usually",
        "zh": "通常；经常",
        "phonetic": "/ˈjuːʒuəli/",
        "emoji": "⏰",
        "syllables": [
          "us",
          "ua",
          "lly"
        ],
        "tricky": "u"
      },
      {
        "id": "g5s2-u1-spain",
        "unitId": "g5s2-u1",
        "en": "Spain",
        "zh": "西班牙",
        "phonetic": "/speɪn/",
        "emoji": "⏰",
        "syllables": [
          "Spa",
          "in"
        ],
        "tricky": "ai"
      },
      {
        "id": "g5s2-u1-late",
        "unitId": "g5s2-u1",
        "en": "late",
        "zh": "晚的；迟的",
        "phonetic": "/leɪt/",
        "emoji": "⏰",
        "syllables": [
          "la",
          "te"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s2-u1-a-m",
        "unitId": "g5s2-u1",
        "en": "a.m.",
        "zh": "上午；午前",
        "phonetic": "/ˌeɪ ˈem/",
        "emoji": "⏰",
        "syllables": [
          "a.m."
        ],
        "tricky": "a"
      },
      {
        "id": "g5s2-u1-p-m",
        "unitId": "g5s2-u1",
        "en": "p.m.",
        "zh": "总理；首相",
        "phonetic": "/ˌpiː ˈem/",
        "emoji": "⏰",
        "syllables": [
          "p.m."
        ],
        "tricky": "p"
      },
      {
        "id": "g5s2-u1-why",
        "unitId": "g5s2-u1",
        "en": "why",
        "zh": "哎呀！什么？；为什么",
        "phonetic": "/waɪ/",
        "emoji": "⏰",
        "syllables": [
          "w",
          "hy"
        ],
        "tricky": "wh"
      },
      {
        "id": "g5s2-u1-shop",
        "unitId": "g5s2-u1",
        "en": "shop",
        "zh": "商店；店铺",
        "phonetic": "/ʃɑːp/",
        "emoji": "⏰",
        "syllables": [
          "sh",
          "op"
        ],
        "tricky": "sh"
      },
      {
        "id": "g5s2-u1-work",
        "unitId": "g5s2-u1",
        "en": "work",
        "zh": "工作",
        "phonetic": "/wɜːrk/",
        "emoji": "⏰",
        "syllables": [
          "wo",
          "rk"
        ],
        "tricky": "o"
      },
      {
        "id": "g5s2-u1-last",
        "unitId": "g5s2-u1",
        "en": "last",
        "zh": "末尾；最后",
        "phonetic": "/læst/",
        "emoji": "⏰",
        "syllables": [
          "la",
          "st"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s2-u1-sound",
        "unitId": "g5s2-u1",
        "en": "sound",
        "zh": "声音；语音",
        "phonetic": "/saʊnd/",
        "emoji": "⏰",
        "syllables": [
          "sou",
          "nd"
        ],
        "tricky": "ou"
      },
      {
        "id": "g5s2-u1-also",
        "unitId": "g5s2-u1",
        "en": "also",
        "zh": "也；同样",
        "phonetic": "/ˈɔːlsoʊ/",
        "emoji": "⏰",
        "syllables": [
          "al",
          "so"
        ],
        "tricky": "a"
      }
    ]
  },
  {
    "id": "g5s2-u2",
    "edition": "pep",
    "grade": "g5s2",
    "gradeLabel": "五年级下册",
    "unitLabel": "Unit 2",
    "title": "四季小岛游",
    "icon": "🏝️",
    "themeColor": "#F368E0",
    "bossSkin": "boss_dino",
    "bossName": "积木暴龙霸王",
    "sticker": {
      "id": "st-g5s2-u2",
      "name": "四季旅行家",
      "icon": "🏝️",
      "desc": "攻克 五年级下册 Unit 2《四季小岛游》解锁"
    },
    "words": [
      {
        "id": "g5s2-u2-busy",
        "unitId": "g5s2-u2",
        "en": "busy",
        "zh": "忙碌的；热闹的",
        "phonetic": "/ˈbɪzi/",
        "emoji": "🏝️",
        "syllables": [
          "bu",
          "sy"
        ],
        "tricky": "u"
      },
      {
        "id": "g5s2-u2-need",
        "unitId": "g5s2-u2",
        "en": "need",
        "zh": "需要；要求",
        "phonetic": "/niːd/",
        "emoji": "🏝️",
        "syllables": [
          "ne",
          "ed"
        ],
        "tricky": "ee"
      },
      {
        "id": "g5s2-u2-play",
        "unitId": "g5s2-u2",
        "en": "play",
        "zh": "玩耍；戏剧",
        "phonetic": "/pleɪ/",
        "emoji": "🏝️",
        "syllables": [
          "pl",
          "ay"
        ],
        "tricky": "ay"
      },
      {
        "id": "g5s2-u2-letter",
        "unitId": "g5s2-u2",
        "en": "letter",
        "zh": "信；字母",
        "phonetic": "/ˈletər/",
        "emoji": "🏝️",
        "syllables": [
          "lett",
          "er"
        ],
        "tricky": "e"
      },
      {
        "id": "g5s2-u2-live",
        "unitId": "g5s2-u2",
        "en": "live",
        "zh": "居住；生活",
        "phonetic": "/lɪv/",
        "emoji": "🏝️",
        "syllables": [
          "li",
          "ve"
        ],
        "tricky": "i"
      },
      {
        "id": "g5s2-u2-island",
        "unitId": "g5s2-u2",
        "en": "island",
        "zh": "岛屿",
        "phonetic": "/ˈaɪlənd/",
        "emoji": "🏝️",
        "syllables": [
          "isl",
          "and"
        ],
        "tricky": "i"
      },
      {
        "id": "g5s2-u2-always",
        "unitId": "g5s2-u2",
        "en": "always",
        "zh": "永远；一直",
        "phonetic": "/ˈɔːlweɪz/",
        "emoji": "🏝️",
        "syllables": [
          "alw",
          "ays"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s2-u2-cave",
        "unitId": "g5s2-u2",
        "en": "cave",
        "zh": "洞穴；窑洞",
        "phonetic": "/keɪv/",
        "emoji": "🏝️",
        "syllables": [
          "ca",
          "ve"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s2-u2-go-swimming",
        "unitId": "g5s2-u2",
        "en": "go swimming",
        "zh": "去游泳",
        "phonetic": "",
        "emoji": "🏃",
        "syllables": [
          "go",
          "sw",
          "imm",
          "ing"
        ],
        "tricky": "o"
      },
      {
        "id": "g5s2-u2-win",
        "unitId": "g5s2-u2",
        "en": "win",
        "zh": "赢；胜利",
        "phonetic": "/wɪn/",
        "emoji": "🏝️",
        "syllables": [
          "w",
          "in"
        ],
        "tricky": "i"
      },
      {
        "id": "g5s2-u2-spring",
        "unitId": "g5s2-u2",
        "en": "spring",
        "zh": "春天",
        "phonetic": "/sprɪŋ/",
        "emoji": "🌸",
        "syllables": [
          "spr",
          "ing"
        ],
        "tricky": "i"
      },
      {
        "id": "g5s2-u2-summer",
        "unitId": "g5s2-u2",
        "en": "summer",
        "zh": "夏季；全盛时期",
        "phonetic": "/ˈsʌmər/",
        "emoji": "☀️",
        "syllables": [
          "summ",
          "er"
        ],
        "tricky": "u"
      },
      {
        "id": "g5s2-u2-autumn",
        "unitId": "g5s2-u2",
        "en": "autumn",
        "zh": "秋天",
        "phonetic": "/ˈɔːtəm/",
        "emoji": "🍁",
        "syllables": [
          "au",
          "tumn"
        ],
        "tricky": "au"
      },
      {
        "id": "g5s2-u2-winter",
        "unitId": "g5s2-u2",
        "en": "winter",
        "zh": "冬季；年岁",
        "phonetic": "/ˈwɪntər/",
        "emoji": "❄️",
        "syllables": [
          "wint",
          "er"
        ],
        "tricky": "i"
      },
      {
        "id": "g5s2-u2-season",
        "unitId": "g5s2-u2",
        "en": "season",
        "zh": "时期；季节",
        "phonetic": "/ˈsiːzn/",
        "emoji": "🏝️",
        "syllables": [
          "sea",
          "son"
        ],
        "tricky": "ea"
      },
      {
        "id": "g5s2-u2-picnic",
        "unitId": "g5s2-u2",
        "en": "picnic",
        "zh": "野餐",
        "phonetic": "/ˈpɪknɪk/",
        "emoji": "🏝️",
        "syllables": [
          "picn",
          "ic"
        ],
        "tricky": "i"
      },
      {
        "id": "g5s2-u2-go-on-a-picnic",
        "unitId": "g5s2-u2",
        "en": "go on a picnic",
        "zh": "去野餐；去野炊",
        "phonetic": "",
        "emoji": "🏃",
        "syllables": [
          "go",
          "on",
          "a",
          "picn",
          "ic"
        ],
        "tricky": "oo"
      },
      {
        "id": "g5s2-u2-pick",
        "unitId": "g5s2-u2",
        "en": "pick",
        "zh": "选择；鹤嘴锄",
        "phonetic": "/pɪk/",
        "emoji": "🏝️",
        "syllables": [
          "pi",
          "ck"
        ],
        "tricky": "i"
      },
      {
        "id": "g5s2-u2-pick-apples",
        "unitId": "g5s2-u2",
        "en": "pick apples",
        "zh": "摘苹果；就像去摘苹果",
        "phonetic": "",
        "emoji": "🏝️",
        "syllables": [
          "pi",
          "ck",
          "app",
          "les"
        ],
        "tricky": "i"
      },
      {
        "id": "g5s2-u2-snowman",
        "unitId": "g5s2-u2",
        "en": "snowman",
        "zh": "雪人",
        "phonetic": "/ˈsnoʊmæn/",
        "emoji": "🏝️",
        "syllables": [
          "sn",
          "ow",
          "man"
        ],
        "tricky": "ow"
      },
      {
        "id": "g5s2-u2-make-a-snowman",
        "unitId": "g5s2-u2",
        "en": "make a snowman",
        "zh": "堆雪人；做雪人",
        "phonetic": "",
        "emoji": "🏝️",
        "syllables": [
          "ma",
          "ke",
          "a",
          "sn",
          "ow",
          "man"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s2-u2-go-swimming-21",
        "unitId": "g5s2-u2",
        "en": "go swimming",
        "zh": "去游泳",
        "phonetic": "",
        "emoji": "🏃",
        "syllables": [
          "go",
          "sw",
          "imm",
          "ing"
        ],
        "tricky": "o"
      },
      {
        "id": "g5s2-u2-which",
        "unitId": "g5s2-u2",
        "en": "which",
        "zh": "哪一个；哪一些",
        "phonetic": "/wɪtʃ/",
        "emoji": "🏝️",
        "syllables": [
          "whi",
          "ch"
        ],
        "tricky": "wh"
      },
      {
        "id": "g5s2-u2-best",
        "unitId": "g5s2-u2",
        "en": "best",
        "zh": "最好的",
        "phonetic": "/best/",
        "emoji": "🏝️",
        "syllables": [
          "be",
          "st"
        ],
        "tricky": "e"
      },
      {
        "id": "g5s2-u2-snow",
        "unitId": "g5s2-u2",
        "en": "snow",
        "zh": "雪；积雪",
        "phonetic": "/snoʊ/",
        "emoji": "❄️",
        "syllables": [
          "sn",
          "ow"
        ],
        "tricky": "ow"
      },
      {
        "id": "g5s2-u2-good-job",
        "unitId": "g5s2-u2",
        "en": "good job",
        "zh": "做得好；干得好",
        "phonetic": "",
        "emoji": "🏝️",
        "syllables": [
          "go",
          "od",
          "job"
        ],
        "tricky": "oo"
      }
    ]
  },
  {
    "id": "g5s2-u3",
    "edition": "pep",
    "grade": "g5s2",
    "gradeLabel": "五年级下册",
    "unitLabel": "Unit 3",
    "title": "月历与假日",
    "icon": "🌸",
    "themeColor": "#FF9F43",
    "bossSkin": "boss_dj",
    "bossName": "DJ 墨水大魔王",
    "sticker": {
      "id": "st-g5s2-u3",
      "name": "月历收集者",
      "icon": "🌸",
      "desc": "攻克 五年级下册 Unit 3《月历与假日》解锁"
    },
    "words": [
      {
        "id": "g5s2-u3-because",
        "unitId": "g5s2-u3",
        "en": "because",
        "zh": "因为",
        "phonetic": "/bɪˈkəz/",
        "emoji": "🌸",
        "syllables": [
          "be",
          "cau",
          "se"
        ],
        "tricky": "e"
      },
      {
        "id": "g5s2-u3-vacation",
        "unitId": "g5s2-u3",
        "en": "vacation",
        "zh": "假期",
        "phonetic": "/veɪˈkeɪʃn/",
        "emoji": "🌸",
        "syllables": [
          "va",
          "ca",
          "tion"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s2-u3-all",
        "unitId": "g5s2-u3",
        "en": "all",
        "zh": "全部；都",
        "phonetic": "/ɔːl/",
        "emoji": "🌸",
        "syllables": [
          "a",
          "ll"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s2-u3-pink",
        "unitId": "g5s2-u3",
        "en": "pink",
        "zh": "粉色；粉红色",
        "phonetic": "/pɪŋk/",
        "emoji": "🌈",
        "syllables": [
          "pi",
          "nk"
        ],
        "tricky": "i"
      },
      {
        "id": "g5s2-u3-lovely",
        "unitId": "g5s2-u3",
        "en": "lovely",
        "zh": "可爱的；令人愉快的",
        "phonetic": "/ˈlʌvli/",
        "emoji": "🌸",
        "syllables": [
          "lo",
          "ve",
          "ly"
        ],
        "tricky": "o"
      },
      {
        "id": "g5s2-u3-leaf",
        "unitId": "g5s2-u3",
        "en": "leaf",
        "zh": "树叶",
        "phonetic": "/liːf/",
        "emoji": "🍁",
        "syllables": [
          "le",
          "af"
        ],
        "tricky": "ea"
      },
      {
        "id": "g5s2-u3-fall",
        "unitId": "g5s2-u3",
        "en": "fall",
        "zh": "秋天；落下",
        "phonetic": "/fɔːl/",
        "emoji": "🍁",
        "syllables": [
          "fa",
          "ll"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s2-u3-paint",
        "unitId": "g5s2-u3",
        "en": "paint",
        "zh": "油漆；绘画",
        "phonetic": "/peɪnt/",
        "emoji": "✏️",
        "syllables": [
          "pai",
          "nt"
        ],
        "tricky": "ai"
      },
      {
        "id": "g5s2-u3-january",
        "unitId": "g5s2-u3",
        "en": "January",
        "zh": "一月",
        "phonetic": "/ˈdʒænjueri/",
        "emoji": "📅",
        "syllables": [
          "Ja",
          "nua",
          "ry"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s2-u3-february",
        "unitId": "g5s2-u3",
        "en": "February",
        "zh": "二月",
        "phonetic": "/ˈfebrueri/",
        "emoji": "📅",
        "syllables": [
          "Febr",
          "ua",
          "ry"
        ],
        "tricky": "e"
      },
      {
        "id": "g5s2-u3-march",
        "unitId": "g5s2-u3",
        "en": "March",
        "zh": "三月",
        "phonetic": "/mɑːrtʃ/",
        "emoji": "📅",
        "syllables": [
          "Mar",
          "ch"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s2-u3-april",
        "unitId": "g5s2-u3",
        "en": "April",
        "zh": "四月",
        "phonetic": "/ˈeɪprəl/",
        "emoji": "📅",
        "syllables": [
          "Apr",
          "il"
        ],
        "tricky": "A"
      },
      {
        "id": "g5s2-u3-may",
        "unitId": "g5s2-u3",
        "en": "May",
        "zh": "可以；能够",
        "phonetic": "/meɪ/",
        "emoji": "📅",
        "syllables": [
          "M",
          "ay"
        ],
        "tricky": "ay"
      },
      {
        "id": "g5s2-u3-june",
        "unitId": "g5s2-u3",
        "en": "June",
        "zh": "六月；琼",
        "phonetic": "/dʒuːn/",
        "emoji": "📅",
        "syllables": [
          "Ju",
          "ne"
        ],
        "tricky": "u"
      },
      {
        "id": "g5s2-u3-july",
        "unitId": "g5s2-u3",
        "en": "July",
        "zh": "七月",
        "phonetic": "/dʒʊˈlaɪ/",
        "emoji": "📅",
        "syllables": [
          "Ju",
          "ly"
        ],
        "tricky": "u"
      },
      {
        "id": "g5s2-u3-august",
        "unitId": "g5s2-u3",
        "en": "August",
        "zh": "八月",
        "phonetic": "/ˈɔːɡəst/",
        "emoji": "📅",
        "syllables": [
          "Au",
          "gust"
        ],
        "tricky": "Au"
      },
      {
        "id": "g5s2-u3-september",
        "unitId": "g5s2-u3",
        "en": "September",
        "zh": "九月",
        "phonetic": "/sepˈtembər/",
        "emoji": "📅",
        "syllables": [
          "Sept",
          "emb",
          "er"
        ],
        "tricky": "e"
      },
      {
        "id": "g5s2-u3-october",
        "unitId": "g5s2-u3",
        "en": "October",
        "zh": "十月",
        "phonetic": "/ɑːkˈtoʊbər/",
        "emoji": "📅",
        "syllables": [
          "Oct",
          "o",
          "ber"
        ],
        "tricky": "O"
      },
      {
        "id": "g5s2-u3-november",
        "unitId": "g5s2-u3",
        "en": "November",
        "zh": "十一月",
        "phonetic": "/noʊˈvembər/",
        "emoji": "📅",
        "syllables": [
          "No",
          "vemb",
          "er"
        ],
        "tricky": "o"
      },
      {
        "id": "g5s2-u3-december",
        "unitId": "g5s2-u3",
        "en": "December",
        "zh": "十二月",
        "phonetic": "/dɪˈsembər/",
        "emoji": "📅",
        "syllables": [
          "De",
          "cemb",
          "er"
        ],
        "tricky": "e"
      },
      {
        "id": "g5s2-u3-few",
        "unitId": "g5s2-u3",
        "en": "few",
        "zh": "很少；几个",
        "phonetic": "/fjuː/",
        "emoji": "🌸",
        "syllables": [
          "f",
          "ew"
        ],
        "tricky": "e"
      },
      {
        "id": "g5s2-u3-a-few",
        "unitId": "g5s2-u3",
        "en": "a few",
        "zh": "几个；〔反语〕很多",
        "phonetic": "",
        "emoji": "🌸",
        "syllables": [
          "a",
          "few"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s2-u3-thing",
        "unitId": "g5s2-u3",
        "en": "thing",
        "zh": "事情；东西",
        "phonetic": "/θɪŋ/",
        "emoji": "🌸",
        "syllables": [
          "thi",
          "ng"
        ],
        "tricky": "th"
      },
      {
        "id": "g5s2-u3-meet",
        "unitId": "g5s2-u3",
        "en": "meet",
        "zh": "满足；遇见",
        "phonetic": "/miːt/",
        "emoji": "🌸",
        "syllables": [
          "me",
          "et"
        ],
        "tricky": "ee"
      },
      {
        "id": "g5s2-u3-sports-meet",
        "unitId": "g5s2-u3",
        "en": "sports meet",
        "zh": "运动会",
        "phonetic": "",
        "emoji": "🌸",
        "syllables": [
          "spo",
          "rts",
          "me",
          "et"
        ],
        "tricky": "o"
      },
      {
        "id": "g5s2-u3-easter",
        "unitId": "g5s2-u3",
        "en": "Easter",
        "zh": "复活节",
        "phonetic": "/ˈiːstər/",
        "emoji": "🎉",
        "syllables": [
          "East",
          "er"
        ],
        "tricky": "Ea"
      }
    ]
  },
  {
    "id": "g5s2-u4",
    "edition": "pep",
    "grade": "g5s2",
    "gradeLabel": "五年级下册",
    "unitLabel": "Unit 4",
    "title": "节日嘉年华",
    "icon": "🎆",
    "themeColor": "#54A0FF",
    "bossSkin": "boss_octo",
    "bossName": "深海章鱼机甲王",
    "sticker": {
      "id": "st-g5s2-u4",
      "name": "节日欢呼王",
      "icon": "🎆",
      "desc": "攻克 五年级下册 Unit 4《节日嘉年华》解锁"
    },
    "words": [
      {
        "id": "g5s2-u4-trip",
        "unitId": "g5s2-u4",
        "en": "trip",
        "zh": "旅行",
        "phonetic": "/trɪp/",
        "emoji": "🎆",
        "syllables": [
          "tr",
          "ip"
        ],
        "tricky": "i"
      },
      {
        "id": "g5s2-u4-year",
        "unitId": "g5s2-u4",
        "en": "year",
        "zh": "年",
        "phonetic": "/jɪr/",
        "emoji": "📅",
        "syllables": [
          "ye",
          "ar"
        ],
        "tricky": "ear"
      },
      {
        "id": "g5s2-u4-plant",
        "unitId": "g5s2-u4",
        "en": "plant",
        "zh": "植物；种植",
        "phonetic": "/plænt/",
        "emoji": "🌸",
        "syllables": [
          "pla",
          "nt"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s2-u4-contest",
        "unitId": "g5s2-u4",
        "en": "contest",
        "zh": "竞赛；争夺",
        "phonetic": "/ˈkɑːntest/",
        "emoji": "🎆",
        "syllables": [
          "co",
          "nt",
          "est"
        ],
        "tricky": "o"
      },
      {
        "id": "g5s2-u4-the-great-wall",
        "unitId": "g5s2-u4",
        "en": "the Great Wall",
        "zh": "长城",
        "phonetic": "",
        "emoji": "🎆",
        "syllables": [
          "the",
          "Gre",
          "at",
          "Wa",
          "ll"
        ],
        "tricky": "th"
      },
      {
        "id": "g5s2-u4-national",
        "unitId": "g5s2-u4",
        "en": "national",
        "zh": "国家的；国民的",
        "phonetic": "/ˈnæʃnəl/",
        "emoji": "🎆",
        "syllables": [
          "na",
          "tio",
          "nal"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s2-u4-national-day",
        "unitId": "g5s2-u4",
        "en": "National Day",
        "zh": "国庆节",
        "phonetic": "",
        "emoji": "📅",
        "syllables": [
          "Na",
          "tio",
          "nal",
          "Day"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s2-u4-american",
        "unitId": "g5s2-u4",
        "en": "American",
        "zh": "美国的；美国人",
        "phonetic": "/əˈmerɪkən/",
        "emoji": "🎆",
        "syllables": [
          "Ame",
          "ri",
          "can"
        ],
        "tricky": "A"
      },
      {
        "id": "g5s2-u4-thanksgiving",
        "unitId": "g5s2-u4",
        "en": "Thanksgiving",
        "zh": "感恩节",
        "phonetic": "",
        "emoji": "🎆",
        "syllables": [
          "Thank",
          "sgi",
          "ving"
        ],
        "tricky": "Th"
      },
      {
        "id": "g5s2-u4-christmas",
        "unitId": "g5s2-u4",
        "en": "Christmas",
        "zh": "圣诞节",
        "phonetic": "/ˈkrɪsməs/",
        "emoji": "🎉",
        "syllables": [
          "Chr",
          "ist",
          "mas"
        ],
        "tricky": "Ch"
      },
      {
        "id": "g5s2-u4-holiday",
        "unitId": "g5s2-u4",
        "en": "holiday",
        "zh": "假日；节日",
        "phonetic": "/ˈhɑːlədeɪ/",
        "emoji": "🎉",
        "syllables": [
          "ho",
          "li",
          "day"
        ],
        "tricky": "o"
      },
      {
        "id": "g5s2-u4-game",
        "unitId": "g5s2-u4",
        "en": "game",
        "zh": "游戏；比赛",
        "phonetic": "/ɡeɪm/",
        "emoji": "🎆",
        "syllables": [
          "ga",
          "me"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s2-u4-roll",
        "unitId": "g5s2-u4",
        "en": "roll",
        "zh": "卷；卷形物",
        "phonetic": "/roʊl/",
        "emoji": "🎆",
        "syllables": [
          "ro",
          "ll"
        ],
        "tricky": "o"
      },
      {
        "id": "g5s2-u4-look-for",
        "unitId": "g5s2-u4",
        "en": "look for",
        "zh": "寻找；探索",
        "phonetic": "/ˈlʊk fɔːr/",
        "emoji": "🎆",
        "syllables": [
          "lo",
          "ok",
          "for"
        ],
        "tricky": "oo"
      },
      {
        "id": "g5s2-u4-chocolate",
        "unitId": "g5s2-u4",
        "en": "chocolate",
        "zh": "巧克力；巧克力糖",
        "phonetic": "/ˈtʃɔːklət/",
        "emoji": "🍬",
        "syllables": [
          "cho",
          "co",
          "late"
        ],
        "tricky": "ch"
      },
      {
        "id": "g5s2-u4-bunny",
        "unitId": "g5s2-u4",
        "en": "bunny",
        "zh": "兔子；可爱女郎",
        "phonetic": "/ˈbʌni/",
        "emoji": "🐰",
        "syllables": [
          "bun",
          "ny"
        ],
        "tricky": "u"
      },
      {
        "id": "g5s2-u4-rsvp",
        "unitId": "g5s2-u4",
        "en": "RSVP",
        "zh": "请回复(邀请函)",
        "phonetic": "/ˌɑːr es viː ˈpiː/",
        "emoji": "🎆",
        "syllables": [
          "RS",
          "VP"
        ],
        "tricky": "SV"
      },
      {
        "id": "g5s2-u4-by",
        "unitId": "g5s2-u4",
        "en": "by",
        "zh": "乘；在……旁",
        "phonetic": "/baɪ/",
        "emoji": "🎆",
        "syllables": [
          "by"
        ],
        "tricky": "b"
      },
      {
        "id": "g5s2-u4-first",
        "unitId": "g5s2-u4",
        "en": "first",
        "zh": "第一",
        "phonetic": "/fɜːrst/",
        "emoji": "🏅",
        "syllables": [
          "fir",
          "st"
        ],
        "tricky": "i"
      },
      {
        "id": "g5s2-u4-second",
        "unitId": "g5s2-u4",
        "en": "second",
        "zh": "第二；秒",
        "phonetic": "/ˈsekənd/",
        "emoji": "🏅",
        "syllables": [
          "se",
          "cond"
        ],
        "tricky": "e"
      },
      {
        "id": "g5s2-u4-third",
        "unitId": "g5s2-u4",
        "en": "third",
        "zh": "第三",
        "phonetic": "/θɜːrd/",
        "emoji": "🏅",
        "syllables": [
          "thi",
          "rd"
        ],
        "tricky": "th"
      },
      {
        "id": "g5s2-u4-fourth",
        "unitId": "g5s2-u4",
        "en": "fourth",
        "zh": "第四",
        "phonetic": "/fɔːrθ/",
        "emoji": "🏅",
        "syllables": [
          "fou",
          "rth"
        ],
        "tricky": "our"
      },
      {
        "id": "g5s2-u4-fifth",
        "unitId": "g5s2-u4",
        "en": "fifth",
        "zh": "第五",
        "phonetic": "/fɪfθ/",
        "emoji": "🏅",
        "syllables": [
          "fif",
          "th"
        ],
        "tricky": "i"
      },
      {
        "id": "g5s2-u4-twelfth",
        "unitId": "g5s2-u4",
        "en": "twelfth",
        "zh": "第十二；月的第十二日",
        "phonetic": "/twelfθ/",
        "emoji": "🎆",
        "syllables": [
          "tw",
          "el",
          "fth"
        ],
        "tricky": "e"
      },
      {
        "id": "g5s2-u4-twentieth",
        "unitId": "g5s2-u4",
        "en": "twentieth",
        "zh": "第二十",
        "phonetic": "/ˈtwentiəθ/",
        "emoji": "🎆",
        "syllables": [
          "twe",
          "nti",
          "eth"
        ],
        "tricky": "e"
      },
      {
        "id": "g5s2-u4-twenty-first",
        "unitId": "g5s2-u4",
        "en": "twenty-first",
        "zh": "第二十一",
        "phonetic": "/ˌtwenti ˈfɜːrst/",
        "emoji": "🔢",
        "syllables": [
          "twenty-first"
        ],
        "tricky": "e"
      }
    ]
  },
  {
    "id": "g5s2-u5",
    "edition": "pep",
    "grade": "g5s2",
    "gradeLabel": "五年级下册",
    "unitLabel": "Unit 5",
    "title": "萌宠成长记",
    "icon": "🐱",
    "themeColor": "#10AC84",
    "bossSkin": "boss_dino",
    "bossName": "积木暴龙霸王",
    "sticker": {
      "id": "st-g5s2-u5",
      "name": "暖心铲屎官",
      "icon": "🐱",
      "desc": "攻克 五年级下册 Unit 5《萌宠成长记》解锁"
    },
    "words": [
      {
        "id": "g5s2-u5-twenty-third",
        "unitId": "g5s2-u5",
        "en": "twenty-third",
        "zh": "第二十三",
        "phonetic": "",
        "emoji": "🔢",
        "syllables": [
          "twenty-third"
        ],
        "tricky": "e"
      },
      {
        "id": "g5s2-u5-thirtieth",
        "unitId": "g5s2-u5",
        "en": "thirtieth",
        "zh": "第三十",
        "phonetic": "/ˈθɜːrtiəθ/",
        "emoji": "🐱",
        "syllables": [
          "thi",
          "rti",
          "eth"
        ],
        "tricky": "th"
      },
      {
        "id": "g5s2-u5-special",
        "unitId": "g5s2-u5",
        "en": "special",
        "zh": "特别的",
        "phonetic": "/ˈspeʃl/",
        "emoji": "🐱",
        "syllables": [
          "sp",
          "ec",
          "ial"
        ],
        "tricky": "e"
      },
      {
        "id": "g5s2-u5-fool",
        "unitId": "g5s2-u5",
        "en": "fool",
        "zh": "蠢人；愚弄",
        "phonetic": "/fuːl/",
        "emoji": "🐱",
        "syllables": [
          "fo",
          "ol"
        ],
        "tricky": "oo"
      },
      {
        "id": "g5s2-u5-kitten",
        "unitId": "g5s2-u5",
        "en": "kitten",
        "zh": "小猫；小动物",
        "phonetic": "/ˈkɪt(ə)n/",
        "emoji": "🐱",
        "syllables": [
          "kitt",
          "en"
        ],
        "tricky": "i"
      },
      {
        "id": "g5s2-u5-diary",
        "unitId": "g5s2-u5",
        "en": "diary",
        "zh": "日记",
        "phonetic": "/ˈdaɪəri/",
        "emoji": "📖",
        "syllables": [
          "dia",
          "ry"
        ],
        "tricky": "ia"
      },
      {
        "id": "g5s2-u5-still",
        "unitId": "g5s2-u5",
        "en": "still",
        "zh": "仍然；安静的",
        "phonetic": "/stɪl/",
        "emoji": "🐱",
        "syllables": [
          "sti",
          "ll"
        ],
        "tricky": "i"
      },
      {
        "id": "g5s2-u5-noise",
        "unitId": "g5s2-u5",
        "en": "noise",
        "zh": "噪音；响声",
        "phonetic": "/nɔɪz/",
        "emoji": "🐱",
        "syllables": [
          "noi",
          "se"
        ],
        "tricky": "oi"
      },
      {
        "id": "g5s2-u5-fur",
        "unitId": "g5s2-u5",
        "en": "fur",
        "zh": "毛皮",
        "phonetic": "/fɜːr/",
        "emoji": "🐱",
        "syllables": [
          "f",
          "ur"
        ],
        "tricky": "u"
      },
      {
        "id": "g5s2-u5-open",
        "unitId": "g5s2-u5",
        "en": "open",
        "zh": "公开的；敞开的",
        "phonetic": "/ˈoʊpən/",
        "emoji": "🐱",
        "syllables": [
          "op",
          "en"
        ],
        "tricky": "o"
      },
      {
        "id": "g5s2-u5-walk",
        "unitId": "g5s2-u5",
        "en": "walk",
        "zh": "步行；走",
        "phonetic": "/wɔːk/",
        "emoji": "🏃",
        "syllables": [
          "wa",
          "lk"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s2-u5-mine",
        "unitId": "g5s2-u5",
        "en": "mine",
        "zh": "我的",
        "phonetic": "/maɪn/",
        "emoji": "🐱",
        "syllables": [
          "mi",
          "ne"
        ],
        "tricky": "i"
      },
      {
        "id": "g5s2-u5-yours",
        "unitId": "g5s2-u5",
        "en": "yours",
        "zh": "你的；你们的",
        "phonetic": "/jərz/",
        "emoji": "🐱",
        "syllables": [
          "you",
          "rs"
        ],
        "tricky": "our"
      },
      {
        "id": "g5s2-u5-his",
        "unitId": "g5s2-u5",
        "en": "his",
        "zh": "他的",
        "phonetic": "/hɪz/",
        "emoji": "🐱",
        "syllables": [
          "h",
          "is"
        ],
        "tricky": "i"
      },
      {
        "id": "g5s2-u5-hers",
        "unitId": "g5s2-u5",
        "en": "hers",
        "zh": "她的",
        "phonetic": "/hɜːrz/",
        "emoji": "🐱",
        "syllables": [
          "he",
          "rs"
        ],
        "tricky": "e"
      },
      {
        "id": "g5s2-u5-theirs",
        "unitId": "g5s2-u5",
        "en": "theirs",
        "zh": "他们的；她们的",
        "phonetic": "/ðerz/",
        "emoji": "🐱",
        "syllables": [
          "the",
          "irs"
        ],
        "tricky": "th"
      },
      {
        "id": "g5s2-u5-ours",
        "unitId": "g5s2-u5",
        "en": "ours",
        "zh": "我们的",
        "phonetic": "/ˈaʊərz/",
        "emoji": "🐱",
        "syllables": [
          "ou",
          "rs"
        ],
        "tricky": "our"
      },
      {
        "id": "g5s2-u5-climbing",
        "unitId": "g5s2-u5",
        "en": "climbing",
        "zh": "爬山；攀登",
        "phonetic": "/ˈklaɪmɪŋ/",
        "emoji": "🐱",
        "syllables": [
          "cl",
          "imb",
          "ing"
        ],
        "tricky": "i"
      },
      {
        "id": "g5s2-u5-eating",
        "unitId": "g5s2-u5",
        "en": "eating",
        "zh": "吃；食物",
        "phonetic": "/ˈiːtɪŋ/",
        "emoji": "🐱",
        "syllables": [
          "ea",
          "ting"
        ],
        "tricky": "ea"
      },
      {
        "id": "g5s2-u5-playing",
        "unitId": "g5s2-u5",
        "en": "playing",
        "zh": "比赛；演奏",
        "phonetic": "/ˈpleɪɪŋ/",
        "emoji": "🐱",
        "syllables": [
          "pl",
          "ay",
          "ing"
        ],
        "tricky": "ay"
      },
      {
        "id": "g5s2-u5-jumping",
        "unitId": "g5s2-u5",
        "en": "jumping",
        "zh": "跳；跳跃",
        "phonetic": "/ˈdʒʌmpɪŋ/",
        "emoji": "🐱",
        "syllables": [
          "ju",
          "mp",
          "ing"
        ],
        "tricky": "u"
      },
      {
        "id": "g5s2-u5-drinking",
        "unitId": "g5s2-u5",
        "en": "drinking",
        "zh": "喝；饮",
        "phonetic": "/ˈdrɪŋkɪŋ/",
        "emoji": "🐱",
        "syllables": [
          "dr",
          "ink",
          "ing"
        ],
        "tricky": "i"
      },
      {
        "id": "g5s2-u5-sleeping",
        "unitId": "g5s2-u5",
        "en": "sleeping",
        "zh": "睡觉",
        "phonetic": "/ˈsliːpɪŋ/",
        "emoji": "🐱",
        "syllables": [
          "sl",
          "eep",
          "ing"
        ],
        "tricky": "ee"
      },
      {
        "id": "g5s2-u5-each",
        "unitId": "g5s2-u5",
        "en": "each",
        "zh": "每；各自的",
        "phonetic": "/iːtʃ/",
        "emoji": "🐱",
        "syllables": [
          "ea",
          "ch"
        ],
        "tricky": "ea"
      },
      {
        "id": "g5s2-u5-other",
        "unitId": "g5s2-u5",
        "en": "other",
        "zh": "其他的；另外的",
        "phonetic": "/ˈʌðər/",
        "emoji": "🐱",
        "syllables": [
          "oth",
          "er"
        ],
        "tricky": "o"
      },
      {
        "id": "g5s2-u5-each-other",
        "unitId": "g5s2-u5",
        "en": "each other",
        "zh": "彼此",
        "phonetic": "",
        "emoji": "🐱",
        "syllables": [
          "ea",
          "ch",
          "oth",
          "er"
        ],
        "tricky": "ea"
      }
    ]
  },
  {
    "id": "g5s2-u6",
    "edition": "pep",
    "grade": "g5s2",
    "gradeLabel": "五年级下册",
    "unitLabel": "Unit 6",
    "title": "文明小规则",
    "icon": "📚",
    "themeColor": "#FF6B6B",
    "bossSkin": "boss_dj",
    "bossName": "DJ 墨水大魔王",
    "sticker": {
      "id": "st-g5s2-u6",
      "name": "规则小卫士",
      "icon": "📚",
      "desc": "攻克 五年级下册 Unit 6《文明小规则》解锁"
    },
    "words": [
      {
        "id": "g5s2-u6-excited",
        "unitId": "g5s2-u6",
        "en": "excited",
        "zh": "激动；唤起",
        "phonetic": "/ɪkˈsaɪtɪd/",
        "emoji": "📚",
        "syllables": [
          "exc",
          "i",
          "ted"
        ],
        "tricky": "e"
      },
      {
        "id": "g5s2-u6-like",
        "unitId": "g5s2-u6",
        "en": "like",
        "zh": "喜欢；想",
        "phonetic": "/laɪk/",
        "emoji": "📚",
        "syllables": [
          "li",
          "ke"
        ],
        "tricky": "i"
      },
      {
        "id": "g5s2-u6-doing-morning-exercises",
        "unitId": "g5s2-u6",
        "en": "doing morning exercises",
        "zh": "正在做早操",
        "phonetic": "",
        "emoji": "📚",
        "syllables": [
          "doi",
          "ng",
          "mo",
          "rn",
          "ing",
          "exerc",
          "i",
          "ses"
        ],
        "tricky": "oi"
      },
      {
        "id": "g5s2-u6-having-class",
        "unitId": "g5s2-u6",
        "en": "having ... class",
        "zh": "正在上课",
        "phonetic": "",
        "emoji": "🏫",
        "syllables": [
          "ha",
          "ving",
          "cla",
          "ss"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s2-u6-eating-lunch",
        "unitId": "g5s2-u6",
        "en": "eating lunch",
        "zh": "正在吃午饭",
        "phonetic": "",
        "emoji": "🍽️",
        "syllables": [
          "ea",
          "ting",
          "lun",
          "ch"
        ],
        "tricky": "ea"
      },
      {
        "id": "g5s2-u6-reading-a-book",
        "unitId": "g5s2-u6",
        "en": "reading a book",
        "zh": "正在看书",
        "phonetic": "",
        "emoji": "📖",
        "syllables": [
          "re",
          "ad",
          "ing",
          "a",
          "bo",
          "ok"
        ],
        "tricky": "ea"
      },
      {
        "id": "g5s2-u6-listening-to-music",
        "unitId": "g5s2-u6",
        "en": "listening to music",
        "zh": "正在听音乐",
        "phonetic": "",
        "emoji": "🎵",
        "syllables": [
          "list",
          "e",
          "ning",
          "to",
          "mu",
          "sic"
        ],
        "tricky": "i"
      },
      {
        "id": "g5s2-u6-keep",
        "unitId": "g5s2-u6",
        "en": "keep",
        "zh": "保持；经营",
        "phonetic": "/kiːp/",
        "emoji": "📚",
        "syllables": [
          "ke",
          "ep"
        ],
        "tricky": "ee"
      },
      {
        "id": "g5s2-u6-keep-to-the-right",
        "unitId": "g5s2-u6",
        "en": "keep to the right",
        "zh": "靠右走",
        "phonetic": "",
        "emoji": "📚",
        "syllables": [
          "ke",
          "ep",
          "to",
          "the",
          "rig",
          "ht"
        ],
        "tricky": "ee"
      },
      {
        "id": "g5s2-u6-keep-your-desk-clean",
        "unitId": "g5s2-u6",
        "en": "keep your desk clean",
        "zh": "保持书桌整洁",
        "phonetic": "",
        "emoji": "🏫",
        "syllables": [
          "ke",
          "ep",
          "yo",
          "ur",
          "de",
          "sk",
          "cle",
          "an"
        ],
        "tricky": "ee"
      },
      {
        "id": "g5s2-u6-talk-quietly",
        "unitId": "g5s2-u6",
        "en": "talk quietly",
        "zh": "小声说话",
        "phonetic": "",
        "emoji": "📚",
        "syllables": [
          "ta",
          "lk",
          "qu",
          "ie",
          "tly"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s2-u6-turn",
        "unitId": "g5s2-u6",
        "en": "turn",
        "zh": "转弯；变化",
        "phonetic": "/tɜːrn/",
        "emoji": "📚",
        "syllables": [
          "tu",
          "rn"
        ],
        "tricky": "u"
      },
      {
        "id": "g5s2-u6-take-turns",
        "unitId": "g5s2-u6",
        "en": "take turns",
        "zh": "替换",
        "phonetic": "",
        "emoji": "📚",
        "syllables": [
          "ta",
          "ke",
          "tur",
          "ns"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s2-u6-bamboo",
        "unitId": "g5s2-u6",
        "en": "bamboo",
        "zh": "竹；竹子",
        "phonetic": "/ˌbæmˈbuː/",
        "emoji": "📚",
        "syllables": [
          "bamb",
          "oo"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s2-u6-its",
        "unitId": "g5s2-u6",
        "en": "its",
        "zh": "它的",
        "phonetic": "/ɪts/",
        "emoji": "📚",
        "syllables": [
          "i",
          "ts"
        ],
        "tricky": "i"
      },
      {
        "id": "g5s2-u6-show",
        "unitId": "g5s2-u6",
        "en": "show",
        "zh": "显示；表演",
        "phonetic": "/ʃoʊ/",
        "emoji": "📚",
        "syllables": [
          "sh",
          "ow"
        ],
        "tricky": "sh"
      },
      {
        "id": "g5s2-u6-anything",
        "unitId": "g5s2-u6",
        "en": "anything",
        "zh": "任何事",
        "phonetic": "/ˈeniθɪŋ/",
        "emoji": "📚",
        "syllables": [
          "an",
          "yth",
          "ing"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s2-u6-else",
        "unitId": "g5s2-u6",
        "en": "else",
        "zh": "别的；其他的",
        "phonetic": "/els/",
        "emoji": "📚",
        "syllables": [
          "el",
          "se"
        ],
        "tricky": "e"
      },
      {
        "id": "g5s2-u6-exhibition",
        "unitId": "g5s2-u6",
        "en": "exhibition",
        "zh": "展览；显示",
        "phonetic": "/ˌeksɪˈbɪʃn/",
        "emoji": "📚",
        "syllables": [
          "exh",
          "ibi",
          "tion"
        ],
        "tricky": "e"
      },
      {
        "id": "g5s2-u6-say",
        "unitId": "g5s2-u6",
        "en": "say",
        "zh": "讲；说明",
        "phonetic": "/seɪ/",
        "emoji": "📚",
        "syllables": [
          "s",
          "ay"
        ],
        "tricky": "ay"
      },
      {
        "id": "g5s2-u6-have-a-look",
        "unitId": "g5s2-u6",
        "en": "have a look",
        "zh": "看一看",
        "phonetic": "",
        "emoji": "📚",
        "syllables": [
          "ha",
          "ve",
          "a",
          "lo",
          "ok"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s2-u6-sushi",
        "unitId": "g5s2-u6",
        "en": "sushi",
        "zh": "寿司",
        "phonetic": "/ˈsuːʃi/",
        "emoji": "📚",
        "syllables": [
          "sus",
          "hi"
        ],
        "tricky": "u"
      },
      {
        "id": "g5s2-u6-teach",
        "unitId": "g5s2-u6",
        "en": "teach",
        "zh": "教；教授",
        "phonetic": "/tiːtʃ/",
        "emoji": "📚",
        "syllables": [
          "tea",
          "ch"
        ],
        "tricky": "ea"
      },
      {
        "id": "g5s2-u6-sure",
        "unitId": "g5s2-u6",
        "en": "sure",
        "zh": "确信的；可靠的",
        "phonetic": "/ʃʊr/",
        "emoji": "📚",
        "syllables": [
          "su",
          "re"
        ],
        "tricky": "u"
      },
      {
        "id": "g5s2-u6-canadian",
        "unitId": "g5s2-u6",
        "en": "Canadian",
        "zh": "加拿大的；加拿大人",
        "phonetic": "/kəˈneɪdiən/",
        "emoji": "📚",
        "syllables": [
          "Ca",
          "na",
          "dian"
        ],
        "tricky": "a"
      },
      {
        "id": "g5s2-u6-spanish",
        "unitId": "g5s2-u6",
        "en": "Spanish",
        "zh": "西班牙语；西班牙人",
        "phonetic": "/ˈspænɪʃ/",
        "emoji": "📚",
        "syllables": [
          "Sp",
          "an",
          "ish"
        ],
        "tricky": "a"
      }
    ]
  },
  {
    "id": "g6s1-u1",
    "edition": "pep",
    "grade": "g6s1",
    "gradeLabel": "六年级上册",
    "unitLabel": "Unit 1",
    "title": "城市寻宝图",
    "icon": "🗺️",
    "themeColor": "#A55EEA",
    "bossSkin": "boss_octo",
    "bossName": "深海章鱼机甲王",
    "sticker": {
      "id": "st-g6s1-u1",
      "name": "街头指路王",
      "icon": "🗺️",
      "desc": "攻克 六年级上册 Unit 1《城市寻宝图》解锁"
    },
    "words": [
      {
        "id": "g6s1-u1-science",
        "unitId": "g6s1-u1",
        "en": "science",
        "zh": "科学",
        "phonetic": "/ˈsaɪəns/",
        "emoji": "🤖",
        "syllables": [
          "sc",
          "ie",
          "nce"
        ],
        "tricky": "ie"
      },
      {
        "id": "g6s1-u1-museum",
        "unitId": "g6s1-u1",
        "en": "museum",
        "zh": "博物馆",
        "phonetic": "/mjuˈziːəm/",
        "emoji": "🏰",
        "syllables": [
          "mu",
          "seum"
        ],
        "tricky": "u"
      },
      {
        "id": "g6s1-u1-post-office",
        "unitId": "g6s1-u1",
        "en": "post office",
        "zh": "邮局",
        "phonetic": "/ˈpost ɔfɪs/",
        "emoji": "🗺️",
        "syllables": [
          "po",
          "st",
          "off",
          "i",
          "ce"
        ],
        "tricky": "o"
      },
      {
        "id": "g6s1-u1-bookstore",
        "unitId": "g6s1-u1",
        "en": "bookstore",
        "zh": "书店",
        "phonetic": "/ˈbʊkstɔːr/",
        "emoji": "📖",
        "syllables": [
          "books",
          "to",
          "re"
        ],
        "tricky": "oo"
      },
      {
        "id": "g6s1-u1-cinema",
        "unitId": "g6s1-u1",
        "en": "cinema",
        "zh": "电影；电影院",
        "phonetic": "/ˈsɪnəmə/",
        "emoji": "🎬",
        "syllables": [
          "ci",
          "ne",
          "ma"
        ],
        "tricky": "i"
      },
      {
        "id": "g6s1-u1-hospital",
        "unitId": "g6s1-u1",
        "en": "hospital",
        "zh": "医院",
        "phonetic": "/ˈhɑːspɪtl/",
        "emoji": "🩺",
        "syllables": [
          "hosp",
          "i",
          "tal"
        ],
        "tricky": "o"
      },
      {
        "id": "g6s1-u1-crossing",
        "unitId": "g6s1-u1",
        "en": "crossing",
        "zh": "十字路口；杂交",
        "phonetic": "/ˈkrɔːsɪŋ/",
        "emoji": "🗺️",
        "syllables": [
          "cr",
          "oss",
          "ing"
        ],
        "tricky": "o"
      },
      {
        "id": "g6s1-u1-turn",
        "unitId": "g6s1-u1",
        "en": "turn",
        "zh": "转弯；变化",
        "phonetic": "/tɜːrn/",
        "emoji": "🗺️",
        "syllables": [
          "tu",
          "rn"
        ],
        "tricky": "u"
      },
      {
        "id": "g6s1-u1-left",
        "unitId": "g6s1-u1",
        "en": "left",
        "zh": "左；离开(过去式)",
        "phonetic": "/left/",
        "emoji": "🗺️",
        "syllables": [
          "le",
          "ft"
        ],
        "tricky": "e"
      },
      {
        "id": "g6s1-u1-straight",
        "unitId": "g6s1-u1",
        "en": "straight",
        "zh": "笔直地",
        "phonetic": "/streɪt/",
        "emoji": "🗺️",
        "syllables": [
          "st",
          "rai",
          "ght"
        ],
        "tricky": "ai"
      },
      {
        "id": "g6s1-u1-right",
        "unitId": "g6s1-u1",
        "en": "right",
        "zh": "右；正确的",
        "phonetic": "/raɪt/",
        "emoji": "🗺️",
        "syllables": [
          "rig",
          "ht"
        ],
        "tricky": "igh"
      },
      {
        "id": "g6s1-u1-ask",
        "unitId": "g6s1-u1",
        "en": "ask",
        "zh": "问；询问",
        "phonetic": "/æsk/",
        "emoji": "🗺️",
        "syllables": [
          "a",
          "sk"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s1-u1-sir",
        "unitId": "g6s1-u1",
        "en": "sir",
        "zh": "先生；爵士",
        "phonetic": "/sɜːr/",
        "emoji": "🗺️",
        "syllables": [
          "s",
          "ir"
        ],
        "tricky": "i"
      },
      {
        "id": "g6s1-u1-interesting",
        "unitId": "g6s1-u1",
        "en": "interesting",
        "zh": "有趣的；引起兴趣的",
        "phonetic": "/ˈɪntrəstɪŋ/",
        "emoji": "🗺️",
        "syllables": [
          "int",
          "erest",
          "ing"
        ],
        "tricky": "i"
      },
      {
        "id": "g6s1-u1-italian",
        "unitId": "g6s1-u1",
        "en": "Italian",
        "zh": "意大利人；意大利语",
        "phonetic": "/ɪˈtæliən/",
        "emoji": "🗺️",
        "syllables": [
          "It",
          "al",
          "ian"
        ],
        "tricky": "I"
      },
      {
        "id": "g6s1-u1-restaurant",
        "unitId": "g6s1-u1",
        "en": "restaurant",
        "zh": "餐馆；饭店",
        "phonetic": "/ˈrestrɑːnt/",
        "emoji": "🗺️",
        "syllables": [
          "rest",
          "au",
          "rant"
        ],
        "tricky": "e"
      },
      {
        "id": "g6s1-u1-pizza",
        "unitId": "g6s1-u1",
        "en": "pizza",
        "zh": "比萨饼",
        "phonetic": "/ˈpiːtsə/",
        "emoji": "🗺️",
        "syllables": [
          "piz",
          "za"
        ],
        "tricky": "i"
      },
      {
        "id": "g6s1-u1-street",
        "unitId": "g6s1-u1",
        "en": "street",
        "zh": "街道",
        "phonetic": "/striːt/",
        "emoji": "🗺️",
        "syllables": [
          "str",
          "eet"
        ],
        "tricky": "ee"
      },
      {
        "id": "g6s1-u1-get",
        "unitId": "g6s1-u1",
        "en": "get",
        "zh": "生殖；幼兽",
        "phonetic": "/ɡet/",
        "emoji": "🗺️",
        "syllables": [
          "g",
          "et"
        ],
        "tricky": "e"
      },
      {
        "id": "g6s1-u1-gps",
        "unitId": "g6s1-u1",
        "en": "GPS",
        "zh": "全球定位系统；通用雷达",
        "phonetic": "/ˌdʒiː piː ˈes/",
        "emoji": "🗺️",
        "syllables": [
          "G",
          "PS"
        ],
        "tricky": "PS"
      },
      {
        "id": "g6s1-u1-gave",
        "unitId": "g6s1-u1",
        "en": "gave",
        "zh": "给予",
        "phonetic": "/ɡeɪv/",
        "emoji": "🗺️",
        "syllables": [
          "ga",
          "ve"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s1-u1-feature",
        "unitId": "g6s1-u1",
        "en": "feature",
        "zh": "特色；特征",
        "phonetic": "/ˈfiːtʃər/",
        "emoji": "🗺️",
        "syllables": [
          "fea",
          "tu",
          "re"
        ],
        "tricky": "ea"
      },
      {
        "id": "g6s1-u1-follow",
        "unitId": "g6s1-u1",
        "en": "follow",
        "zh": "跟随；追随",
        "phonetic": "/ˈfɑːloʊ/",
        "emoji": "🗺️",
        "syllables": [
          "foll",
          "ow"
        ],
        "tricky": "o"
      },
      {
        "id": "g6s1-u1-far",
        "unitId": "g6s1-u1",
        "en": "far",
        "zh": "远的",
        "phonetic": "/fɑːr/",
        "emoji": "🗺️",
        "syllables": [
          "f",
          "ar"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s1-u1-tell",
        "unitId": "g6s1-u1",
        "en": "tell",
        "zh": "告诉；说",
        "phonetic": "/tel/",
        "emoji": "🗺️",
        "syllables": [
          "te",
          "ll"
        ],
        "tricky": "e"
      }
    ]
  },
  {
    "id": "g6s1-u2",
    "edition": "pep",
    "grade": "g6s1",
    "gradeLabel": "六年级上册",
    "unitLabel": "Unit 2",
    "title": "海陆空出行",
    "icon": "🚅",
    "themeColor": "#00D2D3",
    "bossSkin": "boss_dino",
    "bossName": "积木暴龙霸王",
    "sticker": {
      "id": "st-g6s1-u2",
      "name": "交通小专家",
      "icon": "🚅",
      "desc": "攻克 六年级上册 Unit 2《海陆空出行》解锁"
    },
    "words": [
      {
        "id": "g6s1-u2-on-foot",
        "unitId": "g6s1-u2",
        "en": "on foot",
        "zh": "步行",
        "phonetic": "",
        "emoji": "🏃",
        "syllables": [
          "on",
          "fo",
          "ot"
        ],
        "tricky": "o"
      },
      {
        "id": "g6s1-u2-by",
        "unitId": "g6s1-u2",
        "en": "by",
        "zh": "乘；在……旁",
        "phonetic": "/baɪ/",
        "emoji": "🚅",
        "syllables": [
          "by"
        ],
        "tricky": "b"
      },
      {
        "id": "g6s1-u2-bus",
        "unitId": "g6s1-u2",
        "en": "bus",
        "zh": "公共汽车；乘公共汽车",
        "phonetic": "/bʌs/",
        "emoji": "🚌",
        "syllables": [
          "b",
          "us"
        ],
        "tricky": "u"
      },
      {
        "id": "g6s1-u2-plane",
        "unitId": "g6s1-u2",
        "en": "plane",
        "zh": "飞机；平面",
        "phonetic": "/pleɪn/",
        "emoji": "✈️",
        "syllables": [
          "pla",
          "ne"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s1-u2-taxi",
        "unitId": "g6s1-u2",
        "en": "taxi",
        "zh": "出租车",
        "phonetic": "/ˈtæksi/",
        "emoji": "🚗",
        "syllables": [
          "ta",
          "xi"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s1-u2-ship",
        "unitId": "g6s1-u2",
        "en": "ship",
        "zh": "船；舰",
        "phonetic": "/ʃɪp/",
        "emoji": "⛵",
        "syllables": [
          "sh",
          "ip"
        ],
        "tricky": "sh"
      },
      {
        "id": "g6s1-u2-subway",
        "unitId": "g6s1-u2",
        "en": "subway",
        "zh": "地铁",
        "phonetic": "/ˈsʌbweɪ/",
        "emoji": "🚆",
        "syllables": [
          "subw",
          "ay"
        ],
        "tricky": "u"
      },
      {
        "id": "g6s1-u2-train",
        "unitId": "g6s1-u2",
        "en": "train",
        "zh": "火车；训练",
        "phonetic": "/treɪn/",
        "emoji": "🚆",
        "syllables": [
          "tra",
          "in"
        ],
        "tricky": "ai"
      },
      {
        "id": "g6s1-u2-slow",
        "unitId": "g6s1-u2",
        "en": "slow",
        "zh": "慢的",
        "phonetic": "/sloʊ/",
        "emoji": "🚅",
        "syllables": [
          "sl",
          "ow"
        ],
        "tricky": "ow"
      },
      {
        "id": "g6s1-u2-down",
        "unitId": "g6s1-u2",
        "en": "down",
        "zh": "沿着；往下",
        "phonetic": "/daʊn/",
        "emoji": "🚅",
        "syllables": [
          "do",
          "wn"
        ],
        "tricky": "ow"
      },
      {
        "id": "g6s1-u2-slow-down",
        "unitId": "g6s1-u2",
        "en": "slow down",
        "zh": "闲下来；减缓",
        "phonetic": "",
        "emoji": "🚅",
        "syllables": [
          "sl",
          "ow",
          "do",
          "wn"
        ],
        "tricky": "ow"
      },
      {
        "id": "g6s1-u2-stop",
        "unitId": "g6s1-u2",
        "en": "stop",
        "zh": "停止；车站",
        "phonetic": "/stɑːp/",
        "emoji": "🚅",
        "syllables": [
          "st",
          "op"
        ],
        "tricky": "o"
      },
      {
        "id": "g6s1-u2-mrs",
        "unitId": "g6s1-u2",
        "en": "Mrs",
        "zh": "太太；夫人",
        "phonetic": "/ˈmɪsɪz/",
        "emoji": "🚅",
        "syllables": [
          "M",
          "rs"
        ],
        "tricky": "rs"
      },
      {
        "id": "g6s1-u2-early",
        "unitId": "g6s1-u2",
        "en": "early",
        "zh": "早期的；早熟的",
        "phonetic": "/ˈɜːrli/",
        "emoji": "🚅",
        "syllables": [
          "ear",
          "ly"
        ],
        "tricky": "ear"
      },
      {
        "id": "g6s1-u2-helmet",
        "unitId": "g6s1-u2",
        "en": "helmet",
        "zh": "钢盔；头盔",
        "phonetic": "/ˈhelmɪt/",
        "emoji": "🧢",
        "syllables": [
          "helm",
          "et"
        ],
        "tricky": "e"
      },
      {
        "id": "g6s1-u2-must",
        "unitId": "g6s1-u2",
        "en": "must",
        "zh": "必须；一定",
        "phonetic": "/məst/",
        "emoji": "🚅",
        "syllables": [
          "mu",
          "st"
        ],
        "tricky": "u"
      },
      {
        "id": "g6s1-u2-wear",
        "unitId": "g6s1-u2",
        "en": "wear",
        "zh": "衣物；磨损",
        "phonetic": "/wer/",
        "emoji": "🚅",
        "syllables": [
          "we",
          "ar"
        ],
        "tricky": "ear"
      },
      {
        "id": "g6s1-u2-attention",
        "unitId": "g6s1-u2",
        "en": "attention",
        "zh": "注意力；关心",
        "phonetic": "/əˈtenʃn/",
        "emoji": "🚅",
        "syllables": [
          "att",
          "ent",
          "ion"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s1-u2-pay-attention-to",
        "unitId": "g6s1-u2",
        "en": "pay attention to",
        "zh": "注意",
        "phonetic": "",
        "emoji": "🚅",
        "syllables": [
          "pay",
          "att",
          "ent",
          "ion",
          "to"
        ],
        "tricky": "ay"
      },
      {
        "id": "g6s1-u2-traffic",
        "unitId": "g6s1-u2",
        "en": "traffic",
        "zh": "交通；运输",
        "phonetic": "/ˈtræfɪk/",
        "emoji": "🚅",
        "syllables": [
          "tr",
          "af",
          "fic"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s1-u2-traffic-lights",
        "unitId": "g6s1-u2",
        "en": "traffic lights",
        "zh": "交通信号灯；红绿灯",
        "phonetic": "",
        "emoji": "🚅",
        "syllables": [
          "tr",
          "af",
          "fic",
          "ligh",
          "ts"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s1-u2-munich",
        "unitId": "g6s1-u2",
        "en": "Munich",
        "zh": "慕尼黑",
        "phonetic": "/ˈmjuːnɪk/",
        "emoji": "🚅",
        "syllables": [
          "Mu",
          "nich"
        ],
        "tricky": "u"
      },
      {
        "id": "g6s1-u2-germany",
        "unitId": "g6s1-u2",
        "en": "Germany",
        "zh": "德国",
        "phonetic": "/ˈdʒɜːrməni/",
        "emoji": "🚅",
        "syllables": [
          "Germ",
          "a",
          "ny"
        ],
        "tricky": "e"
      },
      {
        "id": "g6s1-u2-alaska",
        "unitId": "g6s1-u2",
        "en": "Alaska",
        "zh": "阿拉斯加州",
        "phonetic": "/əˈlæskə/",
        "emoji": "🚅",
        "syllables": [
          "Ala",
          "ska"
        ],
        "tricky": "A"
      },
      {
        "id": "g6s1-u2-sled",
        "unitId": "g6s1-u2",
        "en": "sled",
        "zh": "雪橇",
        "phonetic": "/sled/",
        "emoji": "🚅",
        "syllables": [
          "sl",
          "ed"
        ],
        "tricky": "e"
      }
    ]
  },
  {
    "id": "g6s1-u3",
    "edition": "pep",
    "grade": "g6s1",
    "gradeLabel": "六年级上册",
    "unitLabel": "Unit 3",
    "title": "奇妙远行记",
    "icon": "🎬",
    "themeColor": "#FF9FF3",
    "bossSkin": "boss_dj",
    "bossName": "DJ 墨水大魔王",
    "sticker": {
      "id": "st-g6s1-u3",
      "name": "旅行策划师",
      "icon": "🎬",
      "desc": "攻克 六年级上册 Unit 3《奇妙远行记》解锁"
    },
    "words": [
      {
        "id": "g6s1-u3-fast",
        "unitId": "g6s1-u3",
        "en": "fast",
        "zh": "斋戒；绝食",
        "phonetic": "/fæst/",
        "emoji": "🎬",
        "syllables": [
          "fa",
          "st"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s1-u3-ferry",
        "unitId": "g6s1-u3",
        "en": "ferry",
        "zh": "渡轮",
        "phonetic": "/ˈferi/",
        "emoji": "⛵",
        "syllables": [
          "fer",
          "ry"
        ],
        "tricky": "e"
      },
      {
        "id": "g6s1-u3-papa-westray",
        "unitId": "g6s1-u3",
        "en": "Papa Westray",
        "zh": "帕帕韦斯特雷(岛名)",
        "phonetic": "",
        "emoji": "🎬",
        "syllables": [
          "Pa",
          "pa",
          "We",
          "st",
          "ray"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s1-u3-scotland",
        "unitId": "g6s1-u3",
        "en": "Scotland",
        "zh": "苏格兰",
        "phonetic": "/ˈskɑːtlənd/",
        "emoji": "🌍",
        "syllables": [
          "Sc",
          "otl",
          "and"
        ],
        "tricky": "o"
      },
      {
        "id": "g6s1-u3-visit",
        "unitId": "g6s1-u3",
        "en": "visit",
        "zh": "访问；参观",
        "phonetic": "/ˈvɪzɪt/",
        "emoji": "🎬",
        "syllables": [
          "vi",
          "sit"
        ],
        "tricky": "i"
      },
      {
        "id": "g6s1-u3-film",
        "unitId": "g6s1-u3",
        "en": "film",
        "zh": "电影；薄膜",
        "phonetic": "/fɪlm/",
        "emoji": "🎬",
        "syllables": [
          "fi",
          "lm"
        ],
        "tricky": "i"
      },
      {
        "id": "g6s1-u3-see-a-film",
        "unitId": "g6s1-u3",
        "en": "see a film",
        "zh": "看电影",
        "phonetic": "",
        "emoji": "🎬",
        "syllables": [
          "see",
          "a",
          "fi",
          "lm"
        ],
        "tricky": "ee"
      },
      {
        "id": "g6s1-u3-trip",
        "unitId": "g6s1-u3",
        "en": "trip",
        "zh": "旅行",
        "phonetic": "/trɪp/",
        "emoji": "🎬",
        "syllables": [
          "tr",
          "ip"
        ],
        "tricky": "i"
      },
      {
        "id": "g6s1-u3-take-a-trip",
        "unitId": "g6s1-u3",
        "en": "take a trip",
        "zh": "去旅行",
        "phonetic": "",
        "emoji": "🎬",
        "syllables": [
          "ta",
          "ke",
          "a",
          "tr",
          "ip"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s1-u3-supermarket",
        "unitId": "g6s1-u3",
        "en": "supermarket",
        "zh": "超市",
        "phonetic": "/ˈsuːpərmɑːrkɪt/",
        "emoji": "🏰",
        "syllables": [
          "su",
          "perm",
          "arket"
        ],
        "tricky": "u"
      },
      {
        "id": "g6s1-u3-evening",
        "unitId": "g6s1-u3",
        "en": "evening",
        "zh": "晚上；傍晚",
        "phonetic": "/ˈiːvnɪŋ/",
        "emoji": "🎬",
        "syllables": [
          "ev",
          "en",
          "ing"
        ],
        "tricky": "e"
      },
      {
        "id": "g6s1-u3-tonight",
        "unitId": "g6s1-u3",
        "en": "tonight",
        "zh": "今晚",
        "phonetic": "/təˈnaɪt/",
        "emoji": "🎬",
        "syllables": [
          "to",
          "ni",
          "ght"
        ],
        "tricky": "o"
      },
      {
        "id": "g6s1-u3-tomorrow",
        "unitId": "g6s1-u3",
        "en": "tomorrow",
        "zh": "明天；未来",
        "phonetic": "/təˈmɑːroʊ/",
        "emoji": "🎬",
        "syllables": [
          "to",
          "morr",
          "ow"
        ],
        "tricky": "o"
      },
      {
        "id": "g6s1-u3-next-week",
        "unitId": "g6s1-u3",
        "en": "next week",
        "zh": "下星期",
        "phonetic": "/nekst wiːk/",
        "emoji": "🎬",
        "syllables": [
          "ne",
          "xt",
          "we",
          "ek"
        ],
        "tricky": "e"
      },
      {
        "id": "g6s1-u3-dictionary",
        "unitId": "g6s1-u3",
        "en": "dictionary",
        "zh": "字典；词典",
        "phonetic": "/ˈdɪkʃəneri/",
        "emoji": "📖",
        "syllables": [
          "dict",
          "io",
          "nary"
        ],
        "tricky": "i"
      },
      {
        "id": "g6s1-u3-comic",
        "unitId": "g6s1-u3",
        "en": "comic",
        "zh": "连环漫画；喜剧演员",
        "phonetic": "/ˈkɑːmɪk/",
        "emoji": "📖",
        "syllables": [
          "co",
          "mic"
        ],
        "tricky": "o"
      },
      {
        "id": "g6s1-u3-comic-book",
        "unitId": "g6s1-u3",
        "en": "comic book",
        "zh": "漫画书",
        "phonetic": "",
        "emoji": "📖",
        "syllables": [
          "co",
          "mic",
          "bo",
          "ok"
        ],
        "tricky": "o"
      },
      {
        "id": "g6s1-u3-word",
        "unitId": "g6s1-u3",
        "en": "word",
        "zh": "单词；话语",
        "phonetic": "/wɜːrd/",
        "emoji": "🎬",
        "syllables": [
          "wo",
          "rd"
        ],
        "tricky": "o"
      },
      {
        "id": "g6s1-u3-word-book",
        "unitId": "g6s1-u3",
        "en": "word book",
        "zh": "词典；字汇表",
        "phonetic": "/ˈwɜːrkˈbʊk/",
        "emoji": "📖",
        "syllables": [
          "wo",
          "rd",
          "bo",
          "ok"
        ],
        "tricky": "o"
      },
      {
        "id": "g6s1-u3-postcard",
        "unitId": "g6s1-u3",
        "en": "postcard",
        "zh": "明信片",
        "phonetic": "/ˈpoʊstkɑːrd/",
        "emoji": "🎬",
        "syllables": [
          "po",
          "stc",
          "ard"
        ],
        "tricky": "o"
      },
      {
        "id": "g6s1-u3-lesson",
        "unitId": "g6s1-u3",
        "en": "lesson",
        "zh": "课；功课",
        "phonetic": "/ˈlesn/",
        "emoji": "🏫",
        "syllables": [
          "less",
          "on"
        ],
        "tricky": "e"
      },
      {
        "id": "g6s1-u3-space",
        "unitId": "g6s1-u3",
        "en": "space",
        "zh": "空间；太空",
        "phonetic": "/speɪs/",
        "emoji": "🎬",
        "syllables": [
          "spa",
          "ce"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s1-u3-travel",
        "unitId": "g6s1-u3",
        "en": "travel",
        "zh": "旅行；游历",
        "phonetic": "/ˈtrævl/",
        "emoji": "🎬",
        "syllables": [
          "tra",
          "vel"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s1-u3-half",
        "unitId": "g6s1-u3",
        "en": "half",
        "zh": "一半；半场",
        "phonetic": "/hæf/",
        "emoji": "🎬",
        "syllables": [
          "ha",
          "lf"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s1-u3-price",
        "unitId": "g6s1-u3",
        "en": "price",
        "zh": "价格；价值",
        "phonetic": "/praɪs/",
        "emoji": "🎬",
        "syllables": [
          "pri",
          "ce"
        ],
        "tricky": "i"
      }
    ]
  },
  {
    "id": "g6s1-u4",
    "edition": "pep",
    "grade": "g6s1",
    "gradeLabel": "六年级上册",
    "unitLabel": "Unit 4",
    "title": "月圆笔友信",
    "icon": "🥮",
    "themeColor": "#F368E0",
    "bossSkin": "boss_octo",
    "bossName": "深海章鱼机甲王",
    "sticker": {
      "id": "st-g6s1-u4",
      "name": "书信传情使",
      "icon": "🥮",
      "desc": "攻克 六年级上册 Unit 4《月圆笔友信》解锁"
    },
    "words": [
      {
        "id": "g6s1-u4-mid-autumn-festival",
        "unitId": "g6s1-u4",
        "en": "Mid-Autumn Festival",
        "zh": "中秋节",
        "phonetic": "",
        "emoji": "🍁",
        "syllables": [
          "Mid-Autumn",
          "Fest",
          "i",
          "val"
        ],
        "tricky": "i"
      },
      {
        "id": "g6s1-u4-together",
        "unitId": "g6s1-u4",
        "en": "together",
        "zh": "新潮的；情绪稳定的",
        "phonetic": "/təˈɡeðər/",
        "emoji": "🥮",
        "syllables": [
          "to",
          "geth",
          "er"
        ],
        "tricky": "o"
      },
      {
        "id": "g6s1-u4-get-together",
        "unitId": "g6s1-u4",
        "en": "get together",
        "zh": "聚在一起",
        "phonetic": "",
        "emoji": "🥮",
        "syllables": [
          "get",
          "to",
          "geth",
          "er"
        ],
        "tricky": "e"
      },
      {
        "id": "g6s1-u4-mooncake",
        "unitId": "g6s1-u4",
        "en": "mooncake",
        "zh": "月饼",
        "phonetic": "/ˈmuːnkeɪk/",
        "emoji": "🍔",
        "syllables": [
          "moonc",
          "a",
          "ke"
        ],
        "tricky": "oo"
      },
      {
        "id": "g6s1-u4-poem",
        "unitId": "g6s1-u4",
        "en": "poem",
        "zh": "诗歌",
        "phonetic": "/ˈpoʊəm/",
        "emoji": "🥮",
        "syllables": [
          "po",
          "em"
        ],
        "tricky": "oe"
      },
      {
        "id": "g6s1-u4-moon",
        "unitId": "g6s1-u4",
        "en": "moon",
        "zh": "月亮",
        "phonetic": "/muːn/",
        "emoji": "🌙",
        "syllables": [
          "mo",
          "on"
        ],
        "tricky": "oo"
      },
      {
        "id": "g6s1-u4-studies",
        "unitId": "g6s1-u4",
        "en": "studies",
        "zh": "学习(三单)",
        "phonetic": "/ˈstʌdiz/",
        "emoji": "🥮",
        "syllables": [
          "st",
          "ud",
          "ies"
        ],
        "tricky": "u"
      },
      {
        "id": "g6s1-u4-puzzle",
        "unitId": "g6s1-u4",
        "en": "puzzle",
        "zh": "谜题；拼图",
        "phonetic": "/ˈpʌzl/",
        "emoji": "🥮",
        "syllables": [
          "puzz",
          "le"
        ],
        "tricky": "u"
      },
      {
        "id": "g6s1-u4-hiking",
        "unitId": "g6s1-u4",
        "en": "hiking",
        "zh": "徒步旅行",
        "phonetic": "/ˈhaɪkɪŋ/",
        "emoji": "🥮",
        "syllables": [
          "hi",
          "king"
        ],
        "tricky": "i"
      },
      {
        "id": "g6s1-u4-pen-pal",
        "unitId": "g6s1-u4",
        "en": "pen pal",
        "zh": "笔友",
        "phonetic": "/ˈpen pæl/",
        "emoji": "✏️",
        "syllables": [
          "pen",
          "pal"
        ],
        "tricky": "e"
      },
      {
        "id": "g6s1-u4-hobby",
        "unitId": "g6s1-u4",
        "en": "hobby",
        "zh": "嗜好；业余爱好",
        "phonetic": "/ˈhɑːbi/",
        "emoji": "🥮",
        "syllables": [
          "hob",
          "by"
        ],
        "tricky": "o"
      },
      {
        "id": "g6s1-u4-jasmine",
        "unitId": "g6s1-u4",
        "en": "jasmine",
        "zh": "茉莉；淡黄色",
        "phonetic": "/ˈdʒæzmɪn/",
        "emoji": "🥮",
        "syllables": [
          "jasm",
          "i",
          "ne"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s1-u4-idea",
        "unitId": "g6s1-u4",
        "en": "idea",
        "zh": "主意；想法",
        "phonetic": "/aɪˈdiːə/",
        "emoji": "🥮",
        "syllables": [
          "id",
          "ea"
        ],
        "tricky": "i"
      },
      {
        "id": "g6s1-u4-canberra",
        "unitId": "g6s1-u4",
        "en": "Canberra",
        "zh": "堪培拉",
        "phonetic": "/ˈkænbərəˌˈkænberə/",
        "emoji": "🥮",
        "syllables": [
          "Ca",
          "nbe",
          "rra"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s1-u4-amazing",
        "unitId": "g6s1-u4",
        "en": "amazing",
        "zh": "令人惊奇的",
        "phonetic": "/əˈmeɪzɪŋ/",
        "emoji": "🥮",
        "syllables": [
          "am",
          "az",
          "ing"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s1-u4-shall",
        "unitId": "g6s1-u4",
        "en": "shall",
        "zh": "应；会",
        "phonetic": "/ʃəl/",
        "emoji": "🥮",
        "syllables": [
          "sha",
          "ll"
        ],
        "tricky": "sh"
      },
      {
        "id": "g6s1-u4-goal",
        "unitId": "g6s1-u4",
        "en": "goal",
        "zh": "目标；球门",
        "phonetic": "/ɡoʊl/",
        "emoji": "🥮",
        "syllables": [
          "go",
          "al"
        ],
        "tricky": "oa"
      },
      {
        "id": "g6s1-u4-join",
        "unitId": "g6s1-u4",
        "en": "join",
        "zh": "参加；结合",
        "phonetic": "/dʒɔɪn/",
        "emoji": "🥮",
        "syllables": [
          "jo",
          "in"
        ],
        "tricky": "oi"
      },
      {
        "id": "g6s1-u4-club",
        "unitId": "g6s1-u4",
        "en": "club",
        "zh": "俱乐部；社团",
        "phonetic": "/klʌb/",
        "emoji": "🥮",
        "syllables": [
          "cl",
          "ub"
        ],
        "tricky": "u"
      },
      {
        "id": "g6s1-u4-share",
        "unitId": "g6s1-u4",
        "en": "share",
        "zh": "份额；股份",
        "phonetic": "/ʃer/",
        "emoji": "🥮",
        "syllables": [
          "sha",
          "re"
        ],
        "tricky": "sh"
      },
      {
        "id": "g6s1-u4-factory",
        "unitId": "g6s1-u4",
        "en": "factory",
        "zh": "工厂；制造厂",
        "phonetic": "/ˈfæktri/",
        "emoji": "🥮",
        "syllables": [
          "fact",
          "o",
          "ry"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s1-u4-worker",
        "unitId": "g6s1-u4",
        "en": "worker",
        "zh": "工人；劳动者",
        "phonetic": "/ˈwɜːrkər/",
        "emoji": "🥮",
        "syllables": [
          "work",
          "er"
        ],
        "tricky": "o"
      },
      {
        "id": "g6s1-u4-postman",
        "unitId": "g6s1-u4",
        "en": "postman",
        "zh": "邮递员；邮差",
        "phonetic": "/ˈpoʊstmən/",
        "emoji": "🥮",
        "syllables": [
          "po",
          "st",
          "man"
        ],
        "tricky": "o"
      },
      {
        "id": "g6s1-u4-businessman",
        "unitId": "g6s1-u4",
        "en": "businessman",
        "zh": "商人",
        "phonetic": "/ˈbɪznəsmæn/",
        "emoji": "🥮",
        "syllables": [
          "bu",
          "si",
          "nessman"
        ],
        "tricky": "u"
      }
    ]
  },
  {
    "id": "g6s1-u5",
    "edition": "pep",
    "grade": "g6s1",
    "gradeLabel": "六年级上册",
    "unitLabel": "Unit 5",
    "title": "梦想职业榜",
    "icon": "🧑‍✈️",
    "themeColor": "#FF9F43",
    "bossSkin": "boss_dino",
    "bossName": "积木暴龙霸王",
    "sticker": {
      "id": "st-g6s1-u5",
      "name": "梦想领航员",
      "icon": "🧑‍✈️",
      "desc": "攻克 六年级上册 Unit 5《梦想职业榜》解锁"
    },
    "words": [
      {
        "id": "g6s1-u5-police-officer",
        "unitId": "g6s1-u5",
        "en": "police officer",
        "zh": "警察",
        "phonetic": "/pəˈlis ˈɔfɪsɚ/",
        "emoji": "👮",
        "syllables": [
          "po",
          "li",
          "ce",
          "off",
          "i",
          "cer"
        ],
        "tricky": "o"
      },
      {
        "id": "g6s1-u5-fisherman",
        "unitId": "g6s1-u5",
        "en": "fisherman",
        "zh": "渔夫；渔人",
        "phonetic": "/ˈfɪʃərmən/",
        "emoji": "🧑‍✈️",
        "syllables": [
          "fish",
          "erm",
          "an"
        ],
        "tricky": "i"
      },
      {
        "id": "g6s1-u5-scientist",
        "unitId": "g6s1-u5",
        "en": "scientist",
        "zh": "科学家",
        "phonetic": "/ˈsaɪəntɪst/",
        "emoji": "🤖",
        "syllables": [
          "sci",
          "ent",
          "ist"
        ],
        "tricky": "ie"
      },
      {
        "id": "g6s1-u5-pilot",
        "unitId": "g6s1-u5",
        "en": "pilot",
        "zh": "飞行员",
        "phonetic": "/ˈpaɪlət/",
        "emoji": "✈️",
        "syllables": [
          "pi",
          "lot"
        ],
        "tricky": "i"
      },
      {
        "id": "g6s1-u5-coach",
        "unitId": "g6s1-u5",
        "en": "coach",
        "zh": "教练",
        "phonetic": "/koʊtʃ/",
        "emoji": "🧑‍✈️",
        "syllables": [
          "coa",
          "ch"
        ],
        "tricky": "oa"
      },
      {
        "id": "g6s1-u5-country",
        "unitId": "g6s1-u5",
        "en": "country",
        "zh": "国家；乡村",
        "phonetic": "/ˈkʌntri/",
        "emoji": "🌍",
        "syllables": [
          "co",
          "un",
          "try"
        ],
        "tricky": "ou"
      },
      {
        "id": "g6s1-u5-head-teacher",
        "unitId": "g6s1-u5",
        "en": "head teacher",
        "zh": "校长；班主任",
        "phonetic": "",
        "emoji": "🏫",
        "syllables": [
          "he",
          "ad",
          "te",
          "ac",
          "her"
        ],
        "tricky": "ea"
      },
      {
        "id": "g6s1-u5-sea",
        "unitId": "g6s1-u5",
        "en": "sea",
        "zh": "大海",
        "phonetic": "/siː/",
        "emoji": "🐟",
        "syllables": [
          "s",
          "ea"
        ],
        "tricky": "ea"
      },
      {
        "id": "g6s1-u5-stay",
        "unitId": "g6s1-u5",
        "en": "stay",
        "zh": "逗留；停止",
        "phonetic": "/steɪ/",
        "emoji": "🧑‍✈️",
        "syllables": [
          "st",
          "ay"
        ],
        "tricky": "ay"
      },
      {
        "id": "g6s1-u5-university",
        "unitId": "g6s1-u5",
        "en": "university",
        "zh": "大学",
        "phonetic": "/ˌjuːnɪˈvɜːrsəti/",
        "emoji": "🏰",
        "syllables": [
          "uni",
          "vers",
          "ity"
        ],
        "tricky": "u"
      },
      {
        "id": "g6s1-u5-gym",
        "unitId": "g6s1-u5",
        "en": "gym",
        "zh": "体育馆",
        "phonetic": "/dʒɪm/",
        "emoji": "🧑‍✈️",
        "syllables": [
          "g",
          "ym"
        ],
        "tricky": "ym"
      },
      {
        "id": "g6s1-u5-if",
        "unitId": "g6s1-u5",
        "en": "if",
        "zh": "如果；即使",
        "phonetic": "/ɪf/",
        "emoji": "🧑‍✈️",
        "syllables": [
          "if"
        ],
        "tricky": "i"
      },
      {
        "id": "g6s1-u5-reporter",
        "unitId": "g6s1-u5",
        "en": "reporter",
        "zh": "记者",
        "phonetic": "/rɪˈpɔːrtər/",
        "emoji": "🧑‍✈️",
        "syllables": [
          "re",
          "port",
          "er"
        ],
        "tricky": "e"
      },
      {
        "id": "g6s1-u5-use",
        "unitId": "g6s1-u5",
        "en": "use",
        "zh": "使用；用途",
        "phonetic": "/juːz/",
        "emoji": "🧑‍✈️",
        "syllables": [
          "u",
          "se"
        ],
        "tricky": "u"
      },
      {
        "id": "g6s1-u5-type",
        "unitId": "g6s1-u5",
        "en": "type",
        "zh": "类型；品种",
        "phonetic": "/taɪp/",
        "emoji": "🧑‍✈️",
        "syllables": [
          "ty",
          "pe"
        ],
        "tricky": "e"
      },
      {
        "id": "g6s1-u5-quickly",
        "unitId": "g6s1-u5",
        "en": "quickly",
        "zh": "迅速地；很快地",
        "phonetic": "/ˈkwɪkli/",
        "emoji": "🧑‍✈️",
        "syllables": [
          "qu",
          "ic",
          "kly"
        ],
        "tricky": "qu"
      },
      {
        "id": "g6s1-u5-secretary",
        "unitId": "g6s1-u5",
        "en": "secretary",
        "zh": "秘书；书记",
        "phonetic": "/ˈsekrəteri/",
        "emoji": "🧑‍✈️",
        "syllables": [
          "secr",
          "eta",
          "ry"
        ],
        "tricky": "e"
      },
      {
        "id": "g6s1-u5-angry",
        "unitId": "g6s1-u5",
        "en": "angry",
        "zh": "生气的；愤怒的",
        "phonetic": "/ˈæŋɡri/",
        "emoji": "😯",
        "syllables": [
          "ang",
          "ry"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s1-u5-afraid",
        "unitId": "g6s1-u5",
        "en": "afraid",
        "zh": "害怕的；恐怕",
        "phonetic": "/əˈfreɪd/",
        "emoji": "😯",
        "syllables": [
          "afr",
          "aid"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s1-u5-sad",
        "unitId": "g6s1-u5",
        "en": "sad",
        "zh": "难过的；悲哀的",
        "phonetic": "/sæd/",
        "emoji": "😯",
        "syllables": [
          "s",
          "ad"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s1-u5-worried",
        "unitId": "g6s1-u5",
        "en": "worried",
        "zh": "担心的",
        "phonetic": "/ˈwɜːrid/",
        "emoji": "😯",
        "syllables": [
          "wo",
          "rr",
          "ied"
        ],
        "tricky": "o"
      },
      {
        "id": "g6s1-u5-happy",
        "unitId": "g6s1-u5",
        "en": "happy",
        "zh": "幸福的；高兴的",
        "phonetic": "/ˈhæpi/",
        "emoji": "😄",
        "syllables": [
          "hap",
          "py"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s1-u5-see-a-doctor",
        "unitId": "g6s1-u5",
        "en": "see a doctor",
        "zh": "去就医；去看医生",
        "phonetic": "",
        "emoji": "🩺",
        "syllables": [
          "see",
          "a",
          "doct",
          "or"
        ],
        "tricky": "ee"
      },
      {
        "id": "g6s1-u5-wear",
        "unitId": "g6s1-u5",
        "en": "wear",
        "zh": "衣物；磨损",
        "phonetic": "/wer/",
        "emoji": "🧑‍✈️",
        "syllables": [
          "we",
          "ar"
        ],
        "tricky": "ear"
      }
    ]
  },
  {
    "id": "g6s1-u6",
    "edition": "pep",
    "grade": "g6s1",
    "gradeLabel": "六年级上册",
    "unitLabel": "Unit 6",
    "title": "情绪魔法瓶",
    "icon": "🫧",
    "themeColor": "#54A0FF",
    "bossSkin": "boss_dj",
    "bossName": "DJ 墨水大魔王",
    "sticker": {
      "id": "st-g6s1-u6",
      "name": "情绪调解师",
      "icon": "🫧",
      "desc": "攻克 六年级上册 Unit 6《情绪魔法瓶》解锁"
    },
    "words": [
      {
        "id": "g6s1-u6-more",
        "unitId": "g6s1-u6",
        "en": "more",
        "zh": "更多的",
        "phonetic": "/mɔːr/",
        "emoji": "🫧",
        "syllables": [
          "mo",
          "re"
        ],
        "tricky": "o"
      },
      {
        "id": "g6s1-u6-deep",
        "unitId": "g6s1-u6",
        "en": "deep",
        "zh": "深的",
        "phonetic": "/diːp/",
        "emoji": "🫧",
        "syllables": [
          "de",
          "ep"
        ],
        "tricky": "ee"
      },
      {
        "id": "g6s1-u6-breath",
        "unitId": "g6s1-u6",
        "en": "breath",
        "zh": "呼吸；气息",
        "phonetic": "/breθ/",
        "emoji": "🫧",
        "syllables": [
          "bre",
          "ath"
        ],
        "tricky": "ea"
      },
      {
        "id": "g6s1-u6-take-a-deep-breath",
        "unitId": "g6s1-u6",
        "en": "take a deep breath",
        "zh": "深呼吸",
        "phonetic": "",
        "emoji": "🫧",
        "syllables": [
          "ta",
          "ke",
          "a",
          "de",
          "ep",
          "bre",
          "ath"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s1-u6-count",
        "unitId": "g6s1-u6",
        "en": "count",
        "zh": "计数；计算",
        "phonetic": "/kaʊnt/",
        "emoji": "🫧",
        "syllables": [
          "cou",
          "nt"
        ],
        "tricky": "ou"
      },
      {
        "id": "g6s1-u6-count-to-ten",
        "unitId": "g6s1-u6",
        "en": "count to ten",
        "zh": "数到十",
        "phonetic": "/kaʊnt tu ten/",
        "emoji": "🔢",
        "syllables": [
          "cou",
          "nt",
          "to",
          "ten"
        ],
        "tricky": "ou"
      },
      {
        "id": "g6s1-u6-chase",
        "unitId": "g6s1-u6",
        "en": "chase",
        "zh": "追逐；追赶",
        "phonetic": "/tʃeɪs/",
        "emoji": "🫧",
        "syllables": [
          "cha",
          "se"
        ],
        "tricky": "ch"
      },
      {
        "id": "g6s1-u6-mice",
        "unitId": "g6s1-u6",
        "en": "mice",
        "zh": "老鼠(复数)",
        "phonetic": "/maɪs/",
        "emoji": "🐭",
        "syllables": [
          "mi",
          "ce"
        ],
        "tricky": "i"
      },
      {
        "id": "g6s1-u6-bad",
        "unitId": "g6s1-u6",
        "en": "bad",
        "zh": "坏事；坏人",
        "phonetic": "/bæd/",
        "emoji": "🫧",
        "syllables": [
          "b",
          "ad"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s1-u6-hurt",
        "unitId": "g6s1-u6",
        "en": "hurt",
        "zh": "痛苦；危害",
        "phonetic": "/hɜːrt/",
        "emoji": "🩺",
        "syllables": [
          "hu",
          "rt"
        ],
        "tricky": "u"
      },
      {
        "id": "g6s1-u6-ill",
        "unitId": "g6s1-u6",
        "en": "ill",
        "zh": "疾病；不幸",
        "phonetic": "/ɪl/",
        "emoji": "🫧",
        "syllables": [
          "i",
          "ll"
        ],
        "tricky": "i"
      },
      {
        "id": "g6s1-u6-wrong",
        "unitId": "g6s1-u6",
        "en": "wrong",
        "zh": "坏事；不公正",
        "phonetic": "/rɔːŋ/",
        "emoji": "🫧",
        "syllables": [
          "wro",
          "ng"
        ],
        "tricky": "o"
      },
      {
        "id": "g6s1-u6-should",
        "unitId": "g6s1-u6",
        "en": "should",
        "zh": "应该；就",
        "phonetic": "/ʃəd/",
        "emoji": "🫧",
        "syllables": [
          "sho",
          "uld"
        ],
        "tricky": "sh"
      },
      {
        "id": "g6s1-u6-feel",
        "unitId": "g6s1-u6",
        "en": "feel",
        "zh": "感觉；触摸",
        "phonetic": "/fiːl/",
        "emoji": "🫧",
        "syllables": [
          "fe",
          "el"
        ],
        "tricky": "ee"
      },
      {
        "id": "g6s1-u6-well",
        "unitId": "g6s1-u6",
        "en": "well",
        "zh": "好；健康",
        "phonetic": "/wel/",
        "emoji": "🫧",
        "syllables": [
          "we",
          "ll"
        ],
        "tricky": "e"
      },
      {
        "id": "g6s1-u6-sit",
        "unitId": "g6s1-u6",
        "en": "sit",
        "zh": "坐；位于",
        "phonetic": "/sɪt/",
        "emoji": "🫧",
        "syllables": [
          "s",
          "it"
        ],
        "tricky": "i"
      },
      {
        "id": "g6s1-u6-grass",
        "unitId": "g6s1-u6",
        "en": "grass",
        "zh": "草；草地",
        "phonetic": "/ɡræs/",
        "emoji": "🌸",
        "syllables": [
          "gra",
          "ss"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s1-u6-hear",
        "unitId": "g6s1-u6",
        "en": "hear",
        "zh": "听；听见",
        "phonetic": "/hɪr/",
        "emoji": "🫧",
        "syllables": [
          "he",
          "ar"
        ],
        "tricky": "ear"
      },
      {
        "id": "g6s1-u6-ant",
        "unitId": "g6s1-u6",
        "en": "ant",
        "zh": "蚂蚁",
        "phonetic": "/ænt/",
        "emoji": "🫧",
        "syllables": [
          "a",
          "nt"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s1-u6-worry",
        "unitId": "g6s1-u6",
        "en": "worry",
        "zh": "担心；烦恼",
        "phonetic": "/ˈwɜːri/",
        "emoji": "🫧",
        "syllables": [
          "wor",
          "ry"
        ],
        "tricky": "o"
      },
      {
        "id": "g6s1-u6-stuck",
        "unitId": "g6s1-u6",
        "en": "stuck",
        "zh": "卡住的；困住的",
        "phonetic": "/stʌk/",
        "emoji": "🫧",
        "syllables": [
          "stu",
          "ck"
        ],
        "tricky": "u"
      },
      {
        "id": "g6s1-u6-mud",
        "unitId": "g6s1-u6",
        "en": "mud",
        "zh": "弄脏；用泥涂",
        "phonetic": "/mʌd/",
        "emoji": "🫧",
        "syllables": [
          "m",
          "ud"
        ],
        "tricky": "u"
      },
      {
        "id": "g6s1-u6-pull",
        "unitId": "g6s1-u6",
        "en": "pull",
        "zh": "拉；拉绳",
        "phonetic": "/pʊl/",
        "emoji": "🫧",
        "syllables": [
          "pu",
          "ll"
        ],
        "tricky": "u"
      },
      {
        "id": "g6s1-u6-everyone",
        "unitId": "g6s1-u6",
        "en": "everyone",
        "zh": "每个人",
        "phonetic": "/ˈevriwʌn/",
        "emoji": "🫧",
        "syllables": [
          "eve",
          "ryo",
          "ne"
        ],
        "tricky": "e"
      }
    ]
  },
  {
    "id": "g6s2-u1",
    "edition": "pep",
    "grade": "g6s2",
    "gradeLabel": "六年级下册",
    "unitLabel": "Unit 1",
    "title": "成长大比拼",
    "icon": "📏",
    "themeColor": "#10AC84",
    "bossSkin": "boss_octo",
    "bossName": "深海章鱼机甲王",
    "sticker": {
      "id": "st-g6s2-u1",
      "name": "测量小能手",
      "icon": "📏",
      "desc": "攻克 六年级下册 Unit 1《成长大比拼》解锁"
    },
    "words": [
      {
        "id": "g6s2-u1-younger",
        "unitId": "g6s2-u1",
        "en": "younger",
        "zh": "更年轻的；年纪较小的",
        "phonetic": "/ˈjʌŋɡər/",
        "emoji": "📏",
        "syllables": [
          "yo",
          "un",
          "ger"
        ],
        "tricky": "ou"
      },
      {
        "id": "g6s2-u1-older",
        "unitId": "g6s2-u1",
        "en": "older",
        "zh": "更年长的；更旧的",
        "phonetic": "/ˈoʊldər/",
        "emoji": "📏",
        "syllables": [
          "old",
          "er"
        ],
        "tricky": "o"
      },
      {
        "id": "g6s2-u1-taller",
        "unitId": "g6s2-u1",
        "en": "taller",
        "zh": "更高的；高一点的",
        "phonetic": "/ˈtɔːlər/",
        "emoji": "📏",
        "syllables": [
          "tall",
          "er"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s2-u1-shorter",
        "unitId": "g6s2-u1",
        "en": "shorter",
        "zh": "较短的；更短的",
        "phonetic": "/ˈʃɔːrtər/",
        "emoji": "📏",
        "syllables": [
          "sh",
          "or",
          "ter"
        ],
        "tricky": "sh"
      },
      {
        "id": "g6s2-u1-longer",
        "unitId": "g6s2-u1",
        "en": "longer",
        "zh": "长的",
        "phonetic": "/lɔːŋɡər/",
        "emoji": "📏",
        "syllables": [
          "long",
          "er"
        ],
        "tricky": "o"
      },
      {
        "id": "g6s2-u1-thinner",
        "unitId": "g6s2-u1",
        "en": "thinner",
        "zh": "较薄的；较瘦的",
        "phonetic": "/ˈθɪnər/",
        "emoji": "📏",
        "syllables": [
          "th",
          "in",
          "ner"
        ],
        "tricky": "th"
      },
      {
        "id": "g6s2-u1-heavier",
        "unitId": "g6s2-u1",
        "en": "heavier",
        "zh": "沉重的；巨大的",
        "phonetic": "/ˈhevɪərðənˈer/",
        "emoji": "📏",
        "syllables": [
          "he",
          "av",
          "ier"
        ],
        "tricky": "ea"
      },
      {
        "id": "g6s2-u1-bigger",
        "unitId": "g6s2-u1",
        "en": "bigger",
        "zh": "更大的",
        "phonetic": "/bɪgə(r)/",
        "emoji": "📏",
        "syllables": [
          "bigg",
          "er"
        ],
        "tricky": "i"
      },
      {
        "id": "g6s2-u1-smaller",
        "unitId": "g6s2-u1",
        "en": "smaller",
        "zh": "较小；更小的",
        "phonetic": "/ˈsmɔːlər/",
        "emoji": "📏",
        "syllables": [
          "sm",
          "al",
          "ler"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s2-u1-stronger",
        "unitId": "g6s2-u1",
        "en": "stronger",
        "zh": "更强壮的",
        "phonetic": "/strɔːŋər/",
        "emoji": "📏",
        "syllables": [
          "st",
          "ron",
          "ger"
        ],
        "tricky": "o"
      },
      {
        "id": "g6s2-u1-dinosaur",
        "unitId": "g6s2-u1",
        "en": "dinosaur",
        "zh": "恐龙",
        "phonetic": "/ˈdaɪnəsɔːr/",
        "emoji": "📏",
        "syllables": [
          "di",
          "no",
          "saur"
        ],
        "tricky": "i"
      },
      {
        "id": "g6s2-u1-hall",
        "unitId": "g6s2-u1",
        "en": "hall",
        "zh": "过道；门厅",
        "phonetic": "/hɔːl/",
        "emoji": "📏",
        "syllables": [
          "ha",
          "ll"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s2-u1-metre",
        "unitId": "g6s2-u1",
        "en": "metre",
        "zh": "米；公尺",
        "phonetic": "/ˈmiːtər/",
        "emoji": "📏",
        "syllables": [
          "met",
          "re"
        ],
        "tricky": "e"
      },
      {
        "id": "g6s2-u1-meter",
        "unitId": "g6s2-u1",
        "en": "meter",
        "zh": "米；仪表",
        "phonetic": "/ˈmiːtər/",
        "emoji": "📏",
        "syllables": [
          "me",
          "ter"
        ],
        "tricky": "e"
      },
      {
        "id": "g6s2-u1-than",
        "unitId": "g6s2-u1",
        "en": "than",
        "zh": "比；除…外",
        "phonetic": "/ðən/",
        "emoji": "📏",
        "syllables": [
          "th",
          "an"
        ],
        "tricky": "th"
      },
      {
        "id": "g6s2-u1-both",
        "unitId": "g6s2-u1",
        "en": "both",
        "zh": "两者都",
        "phonetic": "/boʊθ/",
        "emoji": "📏",
        "syllables": [
          "bo",
          "th"
        ],
        "tricky": "o"
      }
    ]
  },
  {
    "id": "g6s2-u2",
    "edition": "pep",
    "grade": "g6s2",
    "gradeLabel": "六年级下册",
    "unitLabel": "Unit 2",
    "title": "时光照相馆",
    "icon": "📷",
    "themeColor": "#FF6B6B",
    "bossSkin": "boss_dino",
    "bossName": "积木暴龙霸王",
    "sticker": {
      "id": "st-g6s2-u2",
      "name": "时光记录者",
      "icon": "📷",
      "desc": "攻克 六年级下册 Unit 2《时光照相馆》解锁"
    },
    "words": [
      {
        "id": "g6s2-u2-kilogram",
        "unitId": "g6s2-u2",
        "en": "kilogram",
        "zh": "千克；公斤",
        "phonetic": "/ˈkɪləɡræm/",
        "emoji": "📷",
        "syllables": [
          "ki",
          "logr",
          "am"
        ],
        "tricky": "i"
      },
      {
        "id": "g6s2-u2-countryside",
        "unitId": "g6s2-u2",
        "en": "countryside",
        "zh": "乡村；农村",
        "phonetic": "/ˈkʌntrisaɪd/",
        "emoji": "📷",
        "syllables": [
          "count",
          "ry",
          "side"
        ],
        "tricky": "ou"
      },
      {
        "id": "g6s2-u2-lower",
        "unitId": "g6s2-u2",
        "en": "lower",
        "zh": "更低的；放下",
        "phonetic": "/ˈloʊər/",
        "emoji": "📷",
        "syllables": [
          "lo",
          "wer"
        ],
        "tricky": "ow"
      },
      {
        "id": "g6s2-u2-shadow",
        "unitId": "g6s2-u2",
        "en": "shadow",
        "zh": "影子",
        "phonetic": "/ˈʃædoʊ/",
        "emoji": "📷",
        "syllables": [
          "sha",
          "dow"
        ],
        "tricky": "sh"
      },
      {
        "id": "g6s2-u2-smarter",
        "unitId": "g6s2-u2",
        "en": "smarter",
        "zh": "聪明的；精明的",
        "phonetic": "/smɑːrtər/",
        "emoji": "📷",
        "syllables": [
          "sm",
          "ar",
          "ter"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s2-u2-become",
        "unitId": "g6s2-u2",
        "en": "become",
        "zh": "适合；相称",
        "phonetic": "/bɪˈkʌm/",
        "emoji": "📷",
        "syllables": [
          "be",
          "co",
          "me"
        ],
        "tricky": "e"
      },
      {
        "id": "g6s2-u2-cleaned",
        "unitId": "g6s2-u2",
        "en": "cleaned",
        "zh": "打扫；把…弄干净",
        "phonetic": "/kliːnd/",
        "emoji": "📷",
        "syllables": [
          "cl",
          "ea",
          "ned"
        ],
        "tricky": "ea"
      },
      {
        "id": "g6s2-u2-stayed",
        "unitId": "g6s2-u2",
        "en": "stayed",
        "zh": "停留；制止",
        "phonetic": "/steɪd/",
        "emoji": "📷",
        "syllables": [
          "sta",
          "yed"
        ],
        "tricky": "ay"
      },
      {
        "id": "g6s2-u2-washed",
        "unitId": "g6s2-u2",
        "en": "washed",
        "zh": "洗；洗涤",
        "phonetic": "/wɑːʃt/",
        "emoji": "📷",
        "syllables": [
          "wash",
          "ed"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s2-u2-watched",
        "unitId": "g6s2-u2",
        "en": "watched",
        "zh": "观察；注视",
        "phonetic": "",
        "emoji": "📷",
        "syllables": [
          "wa",
          "tc",
          "hed"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s2-u2-had",
        "unitId": "g6s2-u2",
        "en": "had",
        "zh": "有；吃",
        "phonetic": "/həd/",
        "emoji": "📷",
        "syllables": [
          "h",
          "ad"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s2-u2-had-a-cold",
        "unitId": "g6s2-u2",
        "en": "had a cold",
        "zh": "感冒了",
        "phonetic": "",
        "emoji": "❄️",
        "syllables": [
          "had",
          "a",
          "co",
          "ld"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s2-u2-slept",
        "unitId": "g6s2-u2",
        "en": "slept",
        "zh": "睡觉",
        "phonetic": "/slept/",
        "emoji": "📷",
        "syllables": [
          "sle",
          "pt"
        ],
        "tricky": "e"
      },
      {
        "id": "g6s2-u2-read",
        "unitId": "g6s2-u2",
        "en": "read",
        "zh": "阅读；读物",
        "phonetic": "/riːd/",
        "emoji": "📖",
        "syllables": [
          "re",
          "ad"
        ],
        "tricky": "ea"
      },
      {
        "id": "g6s2-u2-saw",
        "unitId": "g6s2-u2",
        "en": "saw",
        "zh": "锯子；谚语",
        "phonetic": "/sɔː/",
        "emoji": "📷",
        "syllables": [
          "s",
          "aw"
        ],
        "tricky": "aw"
      },
      {
        "id": "g6s2-u2-last",
        "unitId": "g6s2-u2",
        "en": "last",
        "zh": "末尾；最后",
        "phonetic": "/læst/",
        "emoji": "📷",
        "syllables": [
          "la",
          "st"
        ],
        "tricky": "a"
      }
    ]
  },
  {
    "id": "g6s2-u3",
    "edition": "pep",
    "grade": "g6s2",
    "gradeLabel": "六年级下册",
    "unitLabel": "Unit 3",
    "title": "昨日故事会",
    "icon": "📖",
    "themeColor": "#A55EEA",
    "bossSkin": "boss_dj",
    "bossName": "DJ 墨水大魔王",
    "sticker": {
      "id": "st-g6s2-u3",
      "name": "故事大王",
      "icon": "📖",
      "desc": "攻克 六年级下册 Unit 3《昨日故事会》解锁"
    },
    "words": [
      {
        "id": "g6s2-u3-yesterday",
        "unitId": "g6s2-u3",
        "en": "yesterday",
        "zh": "昨天；往昔",
        "phonetic": "/ˈjestərdeɪ/",
        "emoji": "📖",
        "syllables": [
          "yest",
          "erd",
          "ay"
        ],
        "tricky": "e"
      },
      {
        "id": "g6s2-u3-before",
        "unitId": "g6s2-u3",
        "en": "before",
        "zh": "在……之前",
        "phonetic": "/bɪˈfɔːr/",
        "emoji": "📖",
        "syllables": [
          "be",
          "fo",
          "re"
        ],
        "tricky": "e"
      },
      {
        "id": "g6s2-u3-drank",
        "unitId": "g6s2-u3",
        "en": "drank",
        "zh": "喝；喝酒",
        "phonetic": "/dræŋk/",
        "emoji": "📖",
        "syllables": [
          "dra",
          "nk"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s2-u3-show",
        "unitId": "g6s2-u3",
        "en": "show",
        "zh": "显示；表演",
        "phonetic": "/ʃoʊ/",
        "emoji": "📖",
        "syllables": [
          "sh",
          "ow"
        ],
        "tricky": "sh"
      },
      {
        "id": "g6s2-u3-magazine",
        "unitId": "g6s2-u3",
        "en": "magazine",
        "zh": "杂志",
        "phonetic": "/ˈmæɡəziːn/",
        "emoji": "📖",
        "syllables": [
          "ma",
          "ga",
          "zine"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s2-u3-better",
        "unitId": "g6s2-u3",
        "en": "better",
        "zh": "长辈；较好者",
        "phonetic": "/ˈbetər/",
        "emoji": "📖",
        "syllables": [
          "bett",
          "er"
        ],
        "tricky": "e"
      },
      {
        "id": "g6s2-u3-faster",
        "unitId": "g6s2-u3",
        "en": "faster",
        "zh": "更快的",
        "phonetic": "/'fastə/",
        "emoji": "📖",
        "syllables": [
          "fast",
          "er"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s2-u3-hotel",
        "unitId": "g6s2-u3",
        "en": "hotel",
        "zh": "旅馆；酒店",
        "phonetic": "/hoʊˈtel/",
        "emoji": "🏰",
        "syllables": [
          "ho",
          "tel"
        ],
        "tricky": "o"
      },
      {
        "id": "g6s2-u3-fixed",
        "unitId": "g6s2-u3",
        "en": "fixed",
        "zh": "确定的；固执的",
        "phonetic": "/fɪkst/",
        "emoji": "📖",
        "syllables": [
          "fi",
          "xed"
        ],
        "tricky": "i"
      },
      {
        "id": "g6s2-u3-broken",
        "unitId": "g6s2-u3",
        "en": "broken",
        "zh": "折断；打碎",
        "phonetic": "/ˈbroʊkən/",
        "emoji": "📖",
        "syllables": [
          "bro",
          "ken"
        ],
        "tricky": "o"
      },
      {
        "id": "g6s2-u3-lamp",
        "unitId": "g6s2-u3",
        "en": "lamp",
        "zh": "灯；照射器",
        "phonetic": "/læmp/",
        "emoji": "📖",
        "syllables": [
          "la",
          "mp"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s2-u3-loud",
        "unitId": "g6s2-u3",
        "en": "loud",
        "zh": "大声的；高声的",
        "phonetic": "/laʊd/",
        "emoji": "📖",
        "syllables": [
          "lo",
          "ud"
        ],
        "tricky": "ou"
      },
      {
        "id": "g6s2-u3-enjoy",
        "unitId": "g6s2-u3",
        "en": "enjoy",
        "zh": "欣赏；享受",
        "phonetic": "/ɪnˈdʒɔɪ/",
        "emoji": "📖",
        "syllables": [
          "enj",
          "oy"
        ],
        "tricky": "e"
      },
      {
        "id": "g6s2-u3-stay",
        "unitId": "g6s2-u3",
        "en": "stay",
        "zh": "逗留；停止",
        "phonetic": "/steɪ/",
        "emoji": "📖",
        "syllables": [
          "st",
          "ay"
        ],
        "tricky": "ay"
      },
      {
        "id": "g6s2-u3-went",
        "unitId": "g6s2-u3",
        "en": "went",
        "zh": "去；过去",
        "phonetic": "/went/",
        "emoji": "📖",
        "syllables": [
          "we",
          "nt"
        ],
        "tricky": "e"
      }
    ]
  },
  {
    "id": "g6s2-u4",
    "edition": "pep",
    "grade": "g6s2",
    "gradeLabel": "六年级下册",
    "unitLabel": "Unit 4",
    "title": "野外露营地",
    "icon": "⛺",
    "themeColor": "#00D2D3",
    "bossSkin": "boss_octo",
    "bossName": "深海章鱼机甲王",
    "sticker": {
      "id": "st-g6s2-u4",
      "name": "露营先锋官",
      "icon": "⛺",
      "desc": "攻克 六年级下册 Unit 4《野外露营地》解锁"
    },
    "words": [
      {
        "id": "g6s2-u4-camp",
        "unitId": "g6s2-u4",
        "en": "camp",
        "zh": "野营；露营",
        "phonetic": "/kæmp/",
        "emoji": "⛺",
        "syllables": [
          "ca",
          "mp"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s2-u4-went-camping",
        "unitId": "g6s2-u4",
        "en": "went camping",
        "zh": "去野营了",
        "phonetic": "",
        "emoji": "⛺",
        "syllables": [
          "we",
          "nt",
          "ca",
          "mp",
          "ing"
        ],
        "tricky": "e"
      },
      {
        "id": "g6s2-u4-fish",
        "unitId": "g6s2-u4",
        "en": "fish",
        "zh": "鱼；钓鱼",
        "phonetic": "/fɪʃ/",
        "emoji": "🐟",
        "syllables": [
          "fi",
          "sh"
        ],
        "tricky": "i"
      },
      {
        "id": "g6s2-u4-went-fishing",
        "unitId": "g6s2-u4",
        "en": "went fishing",
        "zh": "去钓鱼了",
        "phonetic": "",
        "emoji": "⛺",
        "syllables": [
          "we",
          "nt",
          "fi",
          "sh",
          "ing"
        ],
        "tricky": "e"
      },
      {
        "id": "g6s2-u4-rode",
        "unitId": "g6s2-u4",
        "en": "rode",
        "zh": "骑",
        "phonetic": "/roʊd/",
        "emoji": "⛺",
        "syllables": [
          "ro",
          "de"
        ],
        "tricky": "o"
      },
      {
        "id": "g6s2-u4-hurt",
        "unitId": "g6s2-u4",
        "en": "hurt",
        "zh": "痛苦；危害",
        "phonetic": "/hɜːrt/",
        "emoji": "🩺",
        "syllables": [
          "hu",
          "rt"
        ],
        "tricky": "u"
      },
      {
        "id": "g6s2-u4-ate",
        "unitId": "g6s2-u4",
        "en": "ate",
        "zh": "吃",
        "phonetic": "/eɪt/",
        "emoji": "⛺",
        "syllables": [
          "a",
          "te"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s2-u4-took",
        "unitId": "g6s2-u4",
        "en": "took",
        "zh": "拿；取",
        "phonetic": "/tʊk/",
        "emoji": "⛺",
        "syllables": [
          "to",
          "ok"
        ],
        "tricky": "oo"
      },
      {
        "id": "g6s2-u4-took-pictures",
        "unitId": "g6s2-u4",
        "en": "took pictures",
        "zh": "拍了照片",
        "phonetic": "",
        "emoji": "⛺",
        "syllables": [
          "to",
          "ok",
          "pict",
          "u",
          "res"
        ],
        "tricky": "oo"
      },
      {
        "id": "g6s2-u4-bought",
        "unitId": "g6s2-u4",
        "en": "bought",
        "zh": "买",
        "phonetic": "/bɔːt/",
        "emoji": "⛺",
        "syllables": [
          "bou",
          "ght"
        ],
        "tricky": "ou"
      },
      {
        "id": "g6s2-u4-gift",
        "unitId": "g6s2-u4",
        "en": "gift",
        "zh": "礼物；天赋",
        "phonetic": "/ɡɪft/",
        "emoji": "⛺",
        "syllables": [
          "gi",
          "ft"
        ],
        "tricky": "i"
      },
      {
        "id": "g6s2-u4-fell",
        "unitId": "g6s2-u4",
        "en": "fell",
        "zh": "一季所伐的木材；折缝",
        "phonetic": "/fel/",
        "emoji": "⛺",
        "syllables": [
          "fe",
          "ll"
        ],
        "tricky": "e"
      },
      {
        "id": "g6s2-u4-off",
        "unitId": "g6s2-u4",
        "en": "off",
        "zh": "离开；脱落",
        "phonetic": "/ɔːf/",
        "emoji": "⛺",
        "syllables": [
          "o",
          "ff"
        ],
        "tricky": "o"
      },
      {
        "id": "g6s2-u4-labour-day",
        "unitId": "g6s2-u4",
        "en": "Labour Day",
        "zh": "劳动节",
        "phonetic": "",
        "emoji": "📅",
        "syllables": [
          "La",
          "bour",
          "Day"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s2-u4-mule",
        "unitId": "g6s2-u4",
        "en": "mule",
        "zh": "骡；倔强之人",
        "phonetic": "/mjuːl/",
        "emoji": "⛺",
        "syllables": [
          "mu",
          "le"
        ],
        "tricky": "u"
      }
    ]
  },
  {
    "id": "g6s2-u5",
    "edition": "pep",
    "grade": "g6s2",
    "gradeLabel": "六年级下册",
    "unitLabel": "Unit 5",
    "title": "海滩趣味谈",
    "icon": "🏖️",
    "themeColor": "#FF9FF3",
    "bossSkin": "boss_dino",
    "bossName": "积木暴龙霸王",
    "sticker": {
      "id": "st-g6s2-u5",
      "name": "海滩小作家",
      "icon": "🏖️",
      "desc": "攻克 六年级下册 Unit 5《海滩趣味谈》解锁"
    },
    "words": [
      {
        "id": "g6s2-u5-turpan",
        "unitId": "g6s2-u5",
        "en": "Turpan",
        "zh": "吐鲁番",
        "phonetic": "",
        "emoji": "🏖️",
        "syllables": [
          "Turp",
          "an"
        ],
        "tricky": "u"
      },
      {
        "id": "g6s2-u5-could",
        "unitId": "g6s2-u5",
        "en": "could",
        "zh": "能；可以(过去式)",
        "phonetic": "/kəd/",
        "emoji": "🏖️",
        "syllables": [
          "cou",
          "ld"
        ],
        "tricky": "ou"
      },
      {
        "id": "g6s2-u5-till",
        "unitId": "g6s2-u5",
        "en": "till",
        "zh": "直到",
        "phonetic": "/tɪl/",
        "emoji": "🏖️",
        "syllables": [
          "ti",
          "ll"
        ],
        "tricky": "i"
      },
      {
        "id": "g6s2-u5-beach",
        "unitId": "g6s2-u5",
        "en": "beach",
        "zh": "海滩；湖滨",
        "phonetic": "/biːtʃ/",
        "emoji": "🏝️",
        "syllables": [
          "bea",
          "ch"
        ],
        "tricky": "ea"
      },
      {
        "id": "g6s2-u5-basket",
        "unitId": "g6s2-u5",
        "en": "basket",
        "zh": "篮子；得分",
        "phonetic": "/ˈbæskɪt/",
        "emoji": "🏖️",
        "syllables": [
          "bask",
          "et"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s2-u5-part",
        "unitId": "g6s2-u5",
        "en": "part",
        "zh": "部分",
        "phonetic": "/pɑːrt/",
        "emoji": "🏖️",
        "syllables": [
          "pa",
          "rt"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s2-u5-licked",
        "unitId": "g6s2-u5",
        "en": "licked",
        "zh": "舔；卷过",
        "phonetic": "/lɪk/",
        "emoji": "🏖️",
        "syllables": [
          "lick",
          "ed"
        ],
        "tricky": "i"
      },
      {
        "id": "g6s2-u5-laughed",
        "unitId": "g6s2-u5",
        "en": "laughed",
        "zh": "笑；为了开玩笑",
        "phonetic": "/læft/",
        "emoji": "🏖️",
        "syllables": [
          "la",
          "ug",
          "hed"
        ],
        "tricky": "au"
      },
      {
        "id": "g6s2-u5-dining-hall",
        "unitId": "g6s2-u5",
        "en": "dining hall",
        "zh": "餐厅；食堂",
        "phonetic": "/ˈdaɪnɪŋ hɔːl/",
        "emoji": "🏖️",
        "syllables": [
          "di",
          "ning",
          "ha",
          "ll"
        ],
        "tricky": "i"
      },
      {
        "id": "g6s2-u5-grass",
        "unitId": "g6s2-u5",
        "en": "grass",
        "zh": "草；草地",
        "phonetic": "/ɡræs/",
        "emoji": "🌸",
        "syllables": [
          "gra",
          "ss"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s2-u5-gym",
        "unitId": "g6s2-u5",
        "en": "gym",
        "zh": "体育馆",
        "phonetic": "/dʒɪm/",
        "emoji": "🏖️",
        "syllables": [
          "g",
          "ym"
        ],
        "tricky": "ym"
      },
      {
        "id": "g6s2-u5-ago",
        "unitId": "g6s2-u5",
        "en": "ago",
        "zh": "以前的；过去的",
        "phonetic": "/əˈɡoʊ/",
        "emoji": "🏖️",
        "syllables": [
          "a",
          "go"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s2-u5-cycling",
        "unitId": "g6s2-u5",
        "en": "cycling",
        "zh": "骑脚踏车消遣；骑脚踏车兜风",
        "phonetic": "/ˈsaɪklɪŋ/",
        "emoji": "🏖️",
        "syllables": [
          "cy",
          "cl",
          "ing"
        ],
        "tricky": "i"
      },
      {
        "id": "g6s2-u5-go-cycling",
        "unitId": "g6s2-u5",
        "en": "go cycling",
        "zh": "去骑自行车；去骑车",
        "phonetic": "",
        "emoji": "🏃",
        "syllables": [
          "go",
          "cy",
          "cl",
          "ing"
        ],
        "tricky": "o"
      },
      {
        "id": "g6s2-u5-ice-skate",
        "unitId": "g6s2-u5",
        "en": "ice-skate",
        "zh": "溜冰；滑冰",
        "phonetic": "/ˈaɪs skeɪt/",
        "emoji": "❄️",
        "syllables": [
          "ice-skate"
        ],
        "tricky": "i"
      }
    ]
  },
  {
    "id": "g6s2-u6",
    "edition": "pep",
    "grade": "g6s2",
    "gradeLabel": "六年级下册",
    "unitLabel": "Unit 6",
    "title": "毕业启航星",
    "icon": "🚀",
    "themeColor": "#F368E0",
    "bossSkin": "boss_dj",
    "bossName": "DJ 墨水大魔王",
    "sticker": {
      "id": "st-g6s2-u6",
      "name": "毕业启航星",
      "icon": "🚀",
      "desc": "攻克 六年级下册 Unit 6《毕业启航星》解锁"
    },
    "words": [
      {
        "id": "g6s2-u6-badminton",
        "unitId": "g6s2-u6",
        "en": "badminton",
        "zh": "羽毛球",
        "phonetic": "/ˈbædmɪntən/",
        "emoji": "⚽",
        "syllables": [
          "badm",
          "int",
          "on"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s2-u6-star",
        "unitId": "g6s2-u6",
        "en": "star",
        "zh": "星星；明星",
        "phonetic": "/stɑːr/",
        "emoji": "⭐",
        "syllables": [
          "st",
          "ar"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s2-u6-easy",
        "unitId": "g6s2-u6",
        "en": "easy",
        "zh": "容易的；舒适的",
        "phonetic": "/ˈiːzi/",
        "emoji": "🚀",
        "syllables": [
          "ea",
          "sy"
        ],
        "tricky": "ea"
      },
      {
        "id": "g6s2-u6-look-up",
        "unitId": "g6s2-u6",
        "en": "look up",
        "zh": "查阅；抬头看",
        "phonetic": "",
        "emoji": "🚀",
        "syllables": [
          "lo",
          "ok",
          "up"
        ],
        "tricky": "oo"
      },
      {
        "id": "g6s2-u6-internet",
        "unitId": "g6s2-u6",
        "en": "Internet",
        "zh": "互联网",
        "phonetic": "/ˈɪntərnet/",
        "emoji": "💻",
        "syllables": [
          "Int",
          "ern",
          "et"
        ],
        "tricky": "I"
      },
      {
        "id": "g6s2-u6-different",
        "unitId": "g6s2-u6",
        "en": "different",
        "zh": "不同的；个别的",
        "phonetic": "/ˈdɪfrənt/",
        "emoji": "🚀",
        "syllables": [
          "diff",
          "e",
          "rent"
        ],
        "tricky": "i"
      },
      {
        "id": "g6s2-u6-active",
        "unitId": "g6s2-u6",
        "en": "active",
        "zh": "主动语态；积极分子",
        "phonetic": "/ˈæktɪv/",
        "emoji": "🚀",
        "syllables": [
          "act",
          "i",
          "ve"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s2-u6-race",
        "unitId": "g6s2-u6",
        "en": "race",
        "zh": "赛跑；比赛",
        "phonetic": "/reɪs/",
        "emoji": "🏃",
        "syllables": [
          "ra",
          "ce"
        ],
        "tricky": "a"
      },
      {
        "id": "g6s2-u6-nothing",
        "unitId": "g6s2-u6",
        "en": "nothing",
        "zh": "没有什么",
        "phonetic": "/ˈnʌθɪŋ/",
        "emoji": "🚀",
        "syllables": [
          "no",
          "th",
          "ing"
        ],
        "tricky": "o"
      },
      {
        "id": "g6s2-u6-thought",
        "unitId": "g6s2-u6",
        "en": "thought",
        "zh": "思想；思考",
        "phonetic": "/θɔːt/",
        "emoji": "🚀",
        "syllables": [
          "th",
          "ou",
          "ght"
        ],
        "tricky": "th"
      },
      {
        "id": "g6s2-u6-felt",
        "unitId": "g6s2-u6",
        "en": "felt",
        "zh": "毡；毡制品",
        "phonetic": "/felt/",
        "emoji": "🚀",
        "syllables": [
          "fe",
          "lt"
        ],
        "tricky": "e"
      },
      {
        "id": "g6s2-u6-cheetah",
        "unitId": "g6s2-u6",
        "en": "cheetah",
        "zh": "猎豹",
        "phonetic": "/ˈtʃiːtə/",
        "emoji": "🚀",
        "syllables": [
          "ch",
          "ee",
          "tah"
        ],
        "tricky": "ch"
      },
      {
        "id": "g6s2-u6-trip",
        "unitId": "g6s2-u6",
        "en": "trip",
        "zh": "旅行",
        "phonetic": "/trɪp/",
        "emoji": "🚀",
        "syllables": [
          "tr",
          "ip"
        ],
        "tricky": "i"
      },
      {
        "id": "g6s2-u6-woke",
        "unitId": "g6s2-u6",
        "en": "woke",
        "zh": "唤醒；激发",
        "phonetic": "/woʊk/",
        "emoji": "🚀",
        "syllables": [
          "wo",
          "ke"
        ],
        "tricky": "o"
      },
      {
        "id": "g6s2-u6-dream",
        "unitId": "g6s2-u6",
        "en": "dream",
        "zh": "梦；梦想",
        "phonetic": "/driːm/",
        "emoji": "🛋️",
        "syllables": [
          "dre",
          "am"
        ],
        "tricky": "ea"
      }
    ]
  }
];
  return { PEP_UNITS };
})();

// === Module: data/words_joinin.js ===
const __wordsJoinIn = (() => {
// 外研社剑桥小学英语 Join In 3–6 年级全 8 册清洗词库（63 单元 1,456 词）
// 由 tools/build_wordbooks.py 从 GitHub MIT 双源自动清洗生成

const JOININ_UNITS = [
  {
    "id": "ji-g3s1-u0",
    "edition": "joinin",
    "grade": "g3s1",
    "gradeLabel": "三年级上册",
    "unitLabel": "Starter",
    "title": "见面问好歌",
    "icon": "👋",
    "themeColor": "#FF9F43",
    "bossSkin": "boss_dj",
    "bossName": "DJ 墨水大魔王",
    "sticker": {
      "id": "st-ji-g3s1-u0",
      "name": "礼貌小天使",
      "icon": "👋",
      "desc": "攻克 Join In 三年级上册 Starter《见面问好歌》解锁"
    },
    "words": [
      {
        "id": "ji-g3s1-u0-and",
        "unitId": "ji-g3s1-u0",
        "en": "and",
        "zh": "和；与",
        "phonetic": "/ənd/",
        "emoji": "👋",
        "syllables": [
          "a",
          "nd"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s1-u0-are",
        "unitId": "ji-g3s1-u0",
        "en": "are",
        "zh": "是",
        "phonetic": "/ər/",
        "emoji": "👋",
        "syllables": [
          "a",
          "re"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s1-u0-begin",
        "unitId": "ji-g3s1-u0",
        "en": "begin",
        "zh": "开始；首先",
        "phonetic": "/bɪˈɡɪn/",
        "emoji": "👋",
        "syllables": [
          "be",
          "gin"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g3s1-u0-child",
        "unitId": "ji-g3s1-u0",
        "en": "child",
        "zh": "孩子",
        "phonetic": "/tʃaɪld/",
        "emoji": "👨‍👩‍👧",
        "syllables": [
          "chi",
          "ld"
        ],
        "tricky": "ch"
      },
      {
        "id": "ji-g3s1-u0-children",
        "unitId": "ji-g3s1-u0",
        "en": "children",
        "zh": "孩子们",
        "phonetic": "/ˈtʃɪldrən/",
        "emoji": "👋",
        "syllables": [
          "ch",
          "ild",
          "ren"
        ],
        "tricky": "ch"
      },
      {
        "id": "ji-g3s1-u0-colour",
        "unitId": "ji-g3s1-u0",
        "en": "colour",
        "zh": "颜色；风格",
        "phonetic": "/ˈkʌlər/",
        "emoji": "🌈",
        "syllables": [
          "co",
          "lour"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g3s1-u0-come",
        "unitId": "ji-g3s1-u0",
        "en": "come",
        "zh": "来；开始",
        "phonetic": "/kʌm/",
        "emoji": "👋",
        "syllables": [
          "co",
          "me"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g3s1-u0-come-on",
        "unitId": "ji-g3s1-u0",
        "en": "come on",
        "zh": "加油；快点",
        "phonetic": "",
        "emoji": "👋",
        "syllables": [
          "co",
          "me",
          "on"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g3s1-u0-draw",
        "unitId": "ji-g3s1-u0",
        "en": "draw",
        "zh": "平局；抽签",
        "phonetic": "/drɔː/",
        "emoji": "✏️",
        "syllables": [
          "dr",
          "aw"
        ],
        "tricky": "aw"
      },
      {
        "id": "ji-g3s1-u0-easy",
        "unitId": "ji-g3s1-u0",
        "en": "easy",
        "zh": "容易的；舒适的",
        "phonetic": "/ˈiːzi/",
        "emoji": "👋",
        "syllables": [
          "ea",
          "sy"
        ],
        "tricky": "ea"
      },
      {
        "id": "ji-g3s1-u0-english",
        "unitId": "ji-g3s1-u0",
        "en": "English",
        "zh": "英语；英国的",
        "phonetic": "/ˈɪŋɡlɪʃ/",
        "emoji": "👋",
        "syllables": [
          "En",
          "gl",
          "ish"
        ],
        "tricky": "E"
      },
      {
        "id": "ji-g3s1-u0-fine",
        "unitId": "ji-g3s1-u0",
        "en": "fine",
        "zh": "好的；晴朗的",
        "phonetic": "/faɪn/",
        "emoji": "👋",
        "syllables": [
          "fi",
          "ne"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s1-u0-good",
        "unitId": "ji-g3s1-u0",
        "en": "good",
        "zh": "好处；善行",
        "phonetic": "/ɡʊd/",
        "emoji": "👋",
        "syllables": [
          "go",
          "od"
        ],
        "tricky": "oo"
      },
      {
        "id": "ji-g3s1-u0-goodbye",
        "unitId": "ji-g3s1-u0",
        "en": "goodbye",
        "zh": "再见",
        "phonetic": "/ˌɡʊdˈbaɪ/",
        "emoji": "👋",
        "syllables": [
          "go",
          "od",
          "bye"
        ],
        "tricky": "oo"
      },
      {
        "id": "ji-g3s1-u0-guess",
        "unitId": "ji-g3s1-u0",
        "en": "guess",
        "zh": "猜测；推测",
        "phonetic": "/ɡes/",
        "emoji": "👋",
        "syllables": [
          "gue",
          "ss"
        ],
        "tricky": "ue"
      },
      {
        "id": "ji-g3s1-u0-hello",
        "unitId": "ji-g3s1-u0",
        "en": "hello",
        "zh": "你好",
        "phonetic": "/həˈləʊ/",
        "emoji": "👋",
        "syllables": [
          "hel",
          "lo"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g3s1-u0-hi",
        "unitId": "ji-g3s1-u0",
        "en": "hi",
        "zh": "嗨；你好",
        "phonetic": "/haɪ/",
        "emoji": "👋",
        "syllables": [
          "hi"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s1-u0-how",
        "unitId": "ji-g3s1-u0",
        "en": "how",
        "zh": "如何；多少",
        "phonetic": "/haʊ/",
        "emoji": "👋",
        "syllables": [
          "h",
          "ow"
        ],
        "tricky": "ow"
      },
      {
        "id": "ji-g3s1-u0-i",
        "unitId": "ji-g3s1-u0",
        "en": "I",
        "zh": "我",
        "phonetic": "/aɪ/",
        "emoji": "👋",
        "syllables": [
          "I"
        ],
        "tricky": "I"
      },
      {
        "id": "ji-g3s1-u0-i-m",
        "unitId": "ji-g3s1-u0",
        "en": "I'm",
        "zh": "我是",
        "phonetic": "",
        "emoji": "👋",
        "syllables": [
          "I'm"
        ],
        "tricky": "I"
      },
      {
        "id": "ji-g3s1-u0-i-am",
        "unitId": "ji-g3s1-u0",
        "en": "I am",
        "zh": "我是；这就是我",
        "phonetic": "",
        "emoji": "👋",
        "syllables": [
          "I",
          "am"
        ],
        "tricky": "Ia"
      },
      {
        "id": "ji-g3s1-u0-in",
        "unitId": "ji-g3s1-u0",
        "en": "in",
        "zh": "在……里",
        "phonetic": "/ɪn/",
        "emoji": "👋",
        "syllables": [
          "in"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s1-u0-is",
        "unitId": "ji-g3s1-u0",
        "en": "is",
        "zh": "是",
        "phonetic": "/ɪz/",
        "emoji": "👋",
        "syllables": [
          "is"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s1-u0-join",
        "unitId": "ji-g3s1-u0",
        "en": "join",
        "zh": "参加；结合",
        "phonetic": "/dʒɔɪn/",
        "emoji": "👋",
        "syllables": [
          "jo",
          "in"
        ],
        "tricky": "oi"
      },
      {
        "id": "ji-g3s1-u0-kid",
        "unitId": "ji-g3s1-u0",
        "en": "kid",
        "zh": "小孩",
        "phonetic": "/kɪd/",
        "emoji": "👨‍👩‍👧",
        "syllables": [
          "k",
          "id"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s1-u0-let",
        "unitId": "ji-g3s1-u0",
        "en": "let",
        "zh": "允许；让",
        "phonetic": "/let/",
        "emoji": "👋",
        "syllables": [
          "l",
          "et"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g3s1-u0-let-s",
        "unitId": "ji-g3s1-u0",
        "en": "let's",
        "zh": "让我们",
        "phonetic": "",
        "emoji": "👋",
        "syllables": [
          "let's"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g3s1-u0-let-us",
        "unitId": "ji-g3s1-u0",
        "en": "let us",
        "zh": "让我们；让我们自己",
        "phonetic": "",
        "emoji": "👋",
        "syllables": [
          "let",
          "us"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g3s1-u0-listen",
        "unitId": "ji-g3s1-u0",
        "en": "listen",
        "zh": "听；倾听",
        "phonetic": "/ˈlɪsn/",
        "emoji": "👋",
        "syllables": [
          "list",
          "en"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s1-u0-listen-to",
        "unitId": "ji-g3s1-u0",
        "en": "listen to",
        "zh": "听",
        "phonetic": "/ˈlɪsn tu/",
        "emoji": "👋",
        "syllables": [
          "list",
          "en",
          "to"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s1-u0-look",
        "unitId": "ji-g3s1-u0",
        "en": "look",
        "zh": "看；期待",
        "phonetic": "/lʊk/",
        "emoji": "👋",
        "syllables": [
          "lo",
          "ok"
        ],
        "tricky": "oo"
      },
      {
        "id": "ji-g3s1-u0-mime",
        "unitId": "ji-g3s1-u0",
        "en": "mime",
        "zh": "哑剧；小丑",
        "phonetic": "/maɪm/",
        "emoji": "👋",
        "syllables": [
          "mi",
          "me"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s1-u0-miss",
        "unitId": "ji-g3s1-u0",
        "en": "Miss",
        "zh": "女士；小姐",
        "phonetic": "",
        "emoji": "👋",
        "syllables": [
          "Mi",
          "ss"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s1-u0-morning",
        "unitId": "ji-g3s1-u0",
        "en": "morning",
        "zh": "早晨；黎明",
        "phonetic": "/ˈmɔːrnɪŋ/",
        "emoji": "👋",
        "syllables": [
          "mo",
          "rn",
          "ing"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g3s1-u0-name",
        "unitId": "ji-g3s1-u0",
        "en": "name",
        "zh": "名称；名字",
        "phonetic": "/neɪm/",
        "emoji": "👋",
        "syllables": [
          "na",
          "me"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s1-u0-ok",
        "unitId": "ji-g3s1-u0",
        "en": "OK",
        "zh": "好；行",
        "phonetic": "/ˌoʊ'keɪ/",
        "emoji": "👋",
        "syllables": [
          "OK"
        ],
        "tricky": "O"
      },
      {
        "id": "ji-g3s1-u0-play",
        "unitId": "ji-g3s1-u0",
        "en": "play",
        "zh": "玩耍；戏剧",
        "phonetic": "/pleɪ/",
        "emoji": "👋",
        "syllables": [
          "pl",
          "ay"
        ],
        "tricky": "ay"
      },
      {
        "id": "ji-g3s1-u0-read",
        "unitId": "ji-g3s1-u0",
        "en": "read",
        "zh": "阅读；读物",
        "phonetic": "/riːd/",
        "emoji": "📖",
        "syllables": [
          "re",
          "ad"
        ],
        "tricky": "ea"
      },
      {
        "id": "ji-g3s1-u0-ready",
        "unitId": "ji-g3s1-u0",
        "en": "ready",
        "zh": "现款；预备好的状态",
        "phonetic": "/ˈredi/",
        "emoji": "👋",
        "syllables": [
          "rea",
          "dy"
        ],
        "tricky": "ea"
      },
      {
        "id": "ji-g3s1-u0-sing",
        "unitId": "ji-g3s1-u0",
        "en": "sing",
        "zh": "演唱；鸣声",
        "phonetic": "/sɪŋ/",
        "emoji": "🎵",
        "syllables": [
          "si",
          "ng"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s1-u0-speak",
        "unitId": "ji-g3s1-u0",
        "en": "speak",
        "zh": "说话；演讲",
        "phonetic": "/spiːk/",
        "emoji": "👋",
        "syllables": [
          "spe",
          "ak"
        ],
        "tricky": "ea"
      },
      {
        "id": "ji-g3s1-u0-the",
        "unitId": "ji-g3s1-u0",
        "en": "the",
        "zh": "这；那",
        "phonetic": "/ðə/",
        "emoji": "👋",
        "syllables": [
          "t",
          "he"
        ],
        "tricky": "th"
      },
      {
        "id": "ji-g3s1-u0-think",
        "unitId": "ji-g3s1-u0",
        "en": "think",
        "zh": "想；想法",
        "phonetic": "/θɪŋk/",
        "emoji": "👋",
        "syllables": [
          "thi",
          "nk"
        ],
        "tricky": "th"
      },
      {
        "id": "ji-g3s1-u0-tiger",
        "unitId": "ji-g3s1-u0",
        "en": "tiger",
        "zh": "老虎；凶暴的人",
        "phonetic": "/ˈtaɪɡər/",
        "emoji": "🐯",
        "syllables": [
          "ti",
          "ger"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s1-u0-today",
        "unitId": "ji-g3s1-u0",
        "en": "today",
        "zh": "今天；现今",
        "phonetic": "/təˈdeɪ/",
        "emoji": "👋",
        "syllables": [
          "to",
          "day"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g3s1-u0-what",
        "unitId": "ji-g3s1-u0",
        "en": "what",
        "zh": "什么；多么",
        "phonetic": "/wʌt/",
        "emoji": "👋",
        "syllables": [
          "wh",
          "at"
        ],
        "tricky": "wh"
      },
      {
        "id": "ji-g3s1-u0-what-s",
        "unitId": "ji-g3s1-u0",
        "en": "what's",
        "zh": "…是什么；…有什么",
        "phonetic": "",
        "emoji": "👋",
        "syllables": [
          "what's"
        ],
        "tricky": "wh"
      },
      {
        "id": "ji-g3s1-u0-what-is",
        "unitId": "ji-g3s1-u0",
        "en": "what is",
        "zh": "是什么",
        "phonetic": "",
        "emoji": "👋",
        "syllables": [
          "wh",
          "at",
          "is"
        ],
        "tricky": "wh"
      },
      {
        "id": "ji-g3s1-u0-write",
        "unitId": "ji-g3s1-u0",
        "en": "write",
        "zh": "写；写字",
        "phonetic": "/raɪt/",
        "emoji": "👋",
        "syllables": [
          "wri",
          "te"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s1-u0-yeah",
        "unitId": "ji-g3s1-u0",
        "en": "yeah",
        "zh": "是",
        "phonetic": "/jeə/",
        "emoji": "👋",
        "syllables": [
          "ye",
          "ah"
        ],
        "tricky": "ea"
      },
      {
        "id": "ji-g3s1-u0-you",
        "unitId": "ji-g3s1-u0",
        "en": "you",
        "zh": "你；你们",
        "phonetic": "/juː/",
        "emoji": "👋",
        "syllables": [
          "y",
          "ou"
        ],
        "tricky": "ou"
      },
      {
        "id": "ji-g3s1-u0-your",
        "unitId": "ji-g3s1-u0",
        "en": "your",
        "zh": "你的；你们的",
        "phonetic": "/jʊr/",
        "emoji": "👋",
        "syllables": [
          "yo",
          "ur"
        ],
        "tricky": "our"
      }
    ]
  },
  {
    "id": "ji-g3s1-u1",
    "edition": "joinin",
    "grade": "g3s1",
    "gradeLabel": "三年级上册",
    "unitLabel": "Unit 1",
    "title": "趣味字母屋",
    "icon": "🍎",
    "themeColor": "#54A0FF",
    "bossSkin": "boss_octo",
    "bossName": "深海章鱼机甲王",
    "sticker": {
      "id": "st-ji-g3s1-u1",
      "name": "字母探险家",
      "icon": "🍎",
      "desc": "攻克 Join In 三年级上册 Unit 1《趣味字母屋》解锁"
    },
    "words": [
      {
        "id": "ji-g3s1-u1-action",
        "unitId": "ji-g3s1-u1",
        "en": "action",
        "zh": "行动；活动",
        "phonetic": "/ˈækʃ(ə)n/",
        "emoji": "🍎",
        "syllables": [
          "act",
          "ion"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s1-u1-apple",
        "unitId": "ji-g3s1-u1",
        "en": "apple",
        "zh": "苹果；苹果树",
        "phonetic": "/ˈæpl/",
        "emoji": "🍎",
        "syllables": [
          "app",
          "le"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s1-u1-bed",
        "unitId": "ji-g3s1-u1",
        "en": "bed",
        "zh": "床；基础",
        "phonetic": "/bed/",
        "emoji": "🛋️",
        "syllables": [
          "b",
          "ed"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g3s1-u1-bye-bye",
        "unitId": "ji-g3s1-u1",
        "en": "bye-bye",
        "zh": "再见",
        "phonetic": "/baɪ baɪ/",
        "emoji": "🍎",
        "syllables": [
          "bye-bye"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g3s1-u1-cat",
        "unitId": "ji-g3s1-u1",
        "en": "cat",
        "zh": "猫",
        "phonetic": "/kæt/",
        "emoji": "🐱",
        "syllables": [
          "c",
          "at"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s1-u1-dog",
        "unitId": "ji-g3s1-u1",
        "en": "dog",
        "zh": "狗",
        "phonetic": "/dɔːɡ/",
        "emoji": "🐶",
        "syllables": [
          "d",
          "og"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g3s1-u1-egg",
        "unitId": "ji-g3s1-u1",
        "en": "egg",
        "zh": "蛋；卵子",
        "phonetic": "/eɡ/",
        "emoji": "🍽️",
        "syllables": [
          "e",
          "gg"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g3s1-u1-go",
        "unitId": "ji-g3s1-u1",
        "en": "go",
        "zh": "去；进行",
        "phonetic": "/ɡoʊ/",
        "emoji": "🏃",
        "syllables": [
          "go"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g3s1-u1-me",
        "unitId": "ji-g3s1-u1",
        "en": "me",
        "zh": "我；自我",
        "phonetic": "/mi/",
        "emoji": "🍎",
        "syllables": [
          "me"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g3s1-u1-my",
        "unitId": "ji-g3s1-u1",
        "en": "my",
        "zh": "我的",
        "phonetic": "/maɪ/",
        "emoji": "🍎",
        "syllables": [
          "my"
        ],
        "tricky": "m"
      },
      {
        "id": "ji-g3s1-u1-new",
        "unitId": "ji-g3s1-u1",
        "en": "new",
        "zh": "新的；新鲜的",
        "phonetic": "/nuː/",
        "emoji": "🍎",
        "syllables": [
          "n",
          "ew"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g3s1-u1-skateboard",
        "unitId": "ji-g3s1-u1",
        "en": "skateboard",
        "zh": "溜冰板；用滑板滑行",
        "phonetic": "/ˈskeɪtbɔːrd/",
        "emoji": "🍎",
        "syllables": [
          "ska",
          "te",
          "board"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s1-u1-this",
        "unitId": "ji-g3s1-u1",
        "en": "this",
        "zh": "这；这个",
        "phonetic": "/ðɪs/",
        "emoji": "🍎",
        "syllables": [
          "th",
          "is"
        ],
        "tricky": "th"
      }
    ]
  },
  {
    "id": "ji-g3s1-u2",
    "edition": "joinin",
    "grade": "g3s1",
    "gradeLabel": "三年级上册",
    "unitLabel": "Unit 2",
    "title": "数字与文具",
    "icon": "🖍️",
    "themeColor": "#10AC84",
    "bossSkin": "boss_dino",
    "bossName": "积木暴龙霸王",
    "sticker": {
      "id": "st-ji-g3s1-u2",
      "name": "数字小神童",
      "icon": "🖍️",
      "desc": "攻克 Join In 三年级上册 Unit 2《数字与文具》解锁"
    },
    "words": [
      {
        "id": "ji-g3s1-u2-box",
        "unitId": "ji-g3s1-u2",
        "en": "box",
        "zh": "箱；盒子",
        "phonetic": "/bɑːks/",
        "emoji": "🖍️",
        "syllables": [
          "b",
          "ox"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g3s1-u2-crayon",
        "unitId": "ji-g3s1-u2",
        "en": "crayon",
        "zh": "蜡笔",
        "phonetic": "/ˈkreɪən/",
        "emoji": "✏️",
        "syllables": [
          "cra",
          "yon"
        ],
        "tricky": "ay"
      },
      {
        "id": "ji-g3s1-u2-do",
        "unitId": "ji-g3s1-u2",
        "en": "do",
        "zh": "行；足够",
        "phonetic": "/duː/",
        "emoji": "🖍️",
        "syllables": [
          "do"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g3s1-u2-eight",
        "unitId": "ji-g3s1-u2",
        "en": "eight",
        "zh": "八；八个",
        "phonetic": "/eɪt/",
        "emoji": "🔢",
        "syllables": [
          "eig",
          "ht"
        ],
        "tricky": "ei"
      },
      {
        "id": "ji-g3s1-u2-five",
        "unitId": "ji-g3s1-u2",
        "en": "five",
        "zh": "五；五个",
        "phonetic": "/faɪv/",
        "emoji": "🔢",
        "syllables": [
          "fi",
          "ve"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s1-u2-flag",
        "unitId": "ji-g3s1-u2",
        "en": "flag",
        "zh": "标志；旗子",
        "phonetic": "/flæɡ/",
        "emoji": "🖍️",
        "syllables": [
          "fl",
          "ag"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s1-u2-four",
        "unitId": "ji-g3s1-u2",
        "en": "four",
        "zh": "四；四个",
        "phonetic": "/fɔːr/",
        "emoji": "🔢",
        "syllables": [
          "fo",
          "ur"
        ],
        "tricky": "our"
      },
      {
        "id": "ji-g3s1-u2-great",
        "unitId": "ji-g3s1-u2",
        "en": "great",
        "zh": "大师；大人物",
        "phonetic": "/ɡreɪt/",
        "emoji": "🖍️",
        "syllables": [
          "gre",
          "at"
        ],
        "tricky": "ea"
      },
      {
        "id": "ji-g3s1-u2-guitar",
        "unitId": "ji-g3s1-u2",
        "en": "guitar",
        "zh": "吉他；六弦琴",
        "phonetic": "/ɡɪˈtɑːr/",
        "emoji": "🎵",
        "syllables": [
          "gui",
          "tar"
        ],
        "tricky": "ui"
      },
      {
        "id": "ji-g3s1-u2-horse",
        "unitId": "ji-g3s1-u2",
        "en": "horse",
        "zh": "马；骑兵",
        "phonetic": "/hɔːrs/",
        "emoji": "🐴",
        "syllables": [
          "hor",
          "se"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g3s1-u2-how-many",
        "unitId": "ji-g3s1-u2",
        "en": "how many",
        "zh": "多少",
        "phonetic": "",
        "emoji": "🖍️",
        "syllables": [
          "how",
          "ma",
          "ny"
        ],
        "tricky": "ow"
      },
      {
        "id": "ji-g3s1-u2-ice-cream",
        "unitId": "ji-g3s1-u2",
        "en": "ice cream",
        "zh": "冰淇淋",
        "phonetic": "/ˈaɪs kriːm/",
        "emoji": "🍨",
        "syllables": [
          "ice",
          "cre",
          "am"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s1-u2-juice",
        "unitId": "ji-g3s1-u2",
        "en": "juice",
        "zh": "汁；液",
        "phonetic": "/dʒuːs/",
        "emoji": "🧃",
        "syllables": [
          "jui",
          "ce"
        ],
        "tricky": "ui"
      },
      {
        "id": "ji-g3s1-u2-jump",
        "unitId": "ji-g3s1-u2",
        "en": "jump",
        "zh": "跳跃；暴涨",
        "phonetic": "/dʒʌmp/",
        "emoji": "🖍️",
        "syllables": [
          "ju",
          "mp"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g3s1-u2-kite",
        "unitId": "ji-g3s1-u2",
        "en": "kite",
        "zh": "风筝；使用空头支票",
        "phonetic": "/kaɪt/",
        "emoji": "🖍️",
        "syllables": [
          "ki",
          "te"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s1-u2-nine",
        "unitId": "ji-g3s1-u2",
        "en": "nine",
        "zh": "九；九个",
        "phonetic": "/naɪn/",
        "emoji": "🔢",
        "syllables": [
          "ni",
          "ne"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s1-u2-no",
        "unitId": "ji-g3s1-u2",
        "en": "no",
        "zh": "不；没有",
        "phonetic": "/noʊ/",
        "emoji": "🖍️",
        "syllables": [
          "no"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g3s1-u2-number",
        "unitId": "ji-g3s1-u2",
        "en": "number",
        "zh": "数；期",
        "phonetic": "/ˈnʌmbər/",
        "emoji": "🖍️",
        "syllables": [
          "numb",
          "er"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g3s1-u2-one",
        "unitId": "ji-g3s1-u2",
        "en": "one",
        "zh": "一个人；任何人",
        "phonetic": "/wʌn/",
        "emoji": "🔢",
        "syllables": [
          "o",
          "ne"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g3s1-u2-phone",
        "unitId": "ji-g3s1-u2",
        "en": "phone",
        "zh": "电话；耳机",
        "phonetic": "/foʊn/",
        "emoji": "🖍️",
        "syllables": [
          "pho",
          "ne"
        ],
        "tricky": "ph"
      },
      {
        "id": "ji-g3s1-u2-prize",
        "unitId": "ji-g3s1-u2",
        "en": "prize",
        "zh": "奖品；奖赏",
        "phonetic": "/praɪz/",
        "emoji": "🖍️",
        "syllables": [
          "pri",
          "ze"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s1-u2-seven",
        "unitId": "ji-g3s1-u2",
        "en": "seven",
        "zh": "七个；七",
        "phonetic": "/ˈsev(ə)n/",
        "emoji": "🔢",
        "syllables": [
          "se",
          "ven"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g3s1-u2-six",
        "unitId": "ji-g3s1-u2",
        "en": "six",
        "zh": "六；六个",
        "phonetic": "/sɪks/",
        "emoji": "🔢",
        "syllables": [
          "s",
          "ix"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s1-u2-snail",
        "unitId": "ji-g3s1-u2",
        "en": "snail",
        "zh": "蜗牛；迟钝的人",
        "phonetic": "/sneɪl/",
        "emoji": "🖍️",
        "syllables": [
          "sna",
          "il"
        ],
        "tricky": "ai"
      },
      {
        "id": "ji-g3s1-u2-super",
        "unitId": "ji-g3s1-u2",
        "en": "super",
        "zh": "特级品；特大号",
        "phonetic": "/ˈsuːpər/",
        "emoji": "🖍️",
        "syllables": [
          "su",
          "per"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g3s1-u2-ten",
        "unitId": "ji-g3s1-u2",
        "en": "ten",
        "zh": "十个；十",
        "phonetic": "/ten/",
        "emoji": "🔢",
        "syllables": [
          "t",
          "en"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g3s1-u2-thank",
        "unitId": "ji-g3s1-u2",
        "en": "thank",
        "zh": "感谢；谢谢",
        "phonetic": "/θæŋk/",
        "emoji": "🖍️",
        "syllables": [
          "tha",
          "nk"
        ],
        "tricky": "th"
      },
      {
        "id": "ji-g3s1-u2-three",
        "unitId": "ji-g3s1-u2",
        "en": "three",
        "zh": "三；三个",
        "phonetic": "/θriː/",
        "emoji": "🔢",
        "syllables": [
          "thr",
          "ee"
        ],
        "tricky": "th"
      },
      {
        "id": "ji-g3s1-u2-two",
        "unitId": "ji-g3s1-u2",
        "en": "two",
        "zh": "二；两个",
        "phonetic": "/tuː/",
        "emoji": "🔢",
        "syllables": [
          "t",
          "wo"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g3s1-u2-yes",
        "unitId": "ji-g3s1-u2",
        "en": "yes",
        "zh": "是的",
        "phonetic": "/jes/",
        "emoji": "🖍️",
        "syllables": [
          "y",
          "es"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g3s1-u2-yippee",
        "unitId": "ji-g3s1-u2",
        "en": "yippee",
        "zh": "快乐等时叫起来的感叹词",
        "phonetic": "/ˈjɪpi/",
        "emoji": "🖍️",
        "syllables": [
          "yipp",
          "ee"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s1-u2-yuk",
        "unitId": "ji-g3s1-u2",
        "en": "yuk",
        "zh": "引起大笑的趣事；咯咯大笑",
        "phonetic": "/jʌk/",
        "emoji": "🖍️",
        "syllables": [
          "y",
          "uk"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g3s1-u2-zero",
        "unitId": "ji-g3s1-u2",
        "en": "zero",
        "zh": "零；零点",
        "phonetic": "/ˈzɪroʊ/",
        "emoji": "🖍️",
        "syllables": [
          "ze",
          "ro"
        ],
        "tricky": "e"
      }
    ]
  },
  {
    "id": "ji-g3s1-u3",
    "edition": "joinin",
    "grade": "g3s1",
    "gradeLabel": "三年级上册",
    "unitLabel": "Unit 3",
    "title": "彩虹调色盘",
    "icon": "🦋",
    "themeColor": "#FF6B6B",
    "bossSkin": "boss_dj",
    "bossName": "DJ 墨水大魔王",
    "sticker": {
      "id": "st-ji-g3s1-u3",
      "name": "调色小画家",
      "icon": "🦋",
      "desc": "攻克 Join In 三年级上册 Unit 3《彩虹调色盘》解锁"
    },
    "words": [
      {
        "id": "ji-g3s1-u3-at",
        "unitId": "ji-g3s1-u3",
        "en": "at",
        "zh": "在(某处/某时)",
        "phonetic": "/ət/",
        "emoji": "🦋",
        "syllables": [
          "at"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s1-u3-black",
        "unitId": "ji-g3s1-u3",
        "en": "black",
        "zh": "黑色",
        "phonetic": "/blæk/",
        "emoji": "⬛",
        "syllables": [
          "bla",
          "ck"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s1-u3-blue",
        "unitId": "ji-g3s1-u3",
        "en": "blue",
        "zh": "蓝色",
        "phonetic": "/bluː/",
        "emoji": "🟦",
        "syllables": [
          "bl",
          "ue"
        ],
        "tricky": "ue"
      },
      {
        "id": "ji-g3s1-u3-brown",
        "unitId": "ji-g3s1-u3",
        "en": "brown",
        "zh": "棕色",
        "phonetic": "/braʊn/",
        "emoji": "🟫",
        "syllables": [
          "bro",
          "wn"
        ],
        "tricky": "ow"
      },
      {
        "id": "ji-g3s1-u3-butterfly",
        "unitId": "ji-g3s1-u3",
        "en": "butterfly",
        "zh": "蝴蝶；蝶泳",
        "phonetic": "/ˈbʌtərflaɪ/",
        "emoji": "🦋",
        "syllables": [
          "butt",
          "erf",
          "ly"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g3s1-u3-door",
        "unitId": "ji-g3s1-u3",
        "en": "door",
        "zh": "门；家",
        "phonetic": "/dɔːr/",
        "emoji": "🦋",
        "syllables": [
          "do",
          "or"
        ],
        "tricky": "oor"
      },
      {
        "id": "ji-g3s1-u3-green",
        "unitId": "ji-g3s1-u3",
        "en": "green",
        "zh": "绿色",
        "phonetic": "/ɡriːn/",
        "emoji": "🟩",
        "syllables": [
          "gre",
          "en"
        ],
        "tricky": "ee"
      },
      {
        "id": "ji-g3s1-u3-grey",
        "unitId": "ji-g3s1-u3",
        "en": "grey",
        "zh": "灰色",
        "phonetic": "/ɡreɪ/",
        "emoji": "🦋",
        "syllables": [
          "gr",
          "ey"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g3s1-u3-heeheehee",
        "unitId": "ji-g3s1-u3",
        "en": "heeheehee",
        "zh": "嘻嘻嘻(笑声)",
        "phonetic": "",
        "emoji": "🦋",
        "syllables": [
          "hee",
          "hee",
          "hee"
        ],
        "tricky": "ee"
      },
      {
        "id": "ji-g3s1-u3-help",
        "unitId": "ji-g3s1-u3",
        "en": "Help!",
        "zh": "救命！帮忙！",
        "phonetic": "/help/",
        "emoji": "🦋",
        "syllables": [
          "Help!"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g3s1-u3-here-you-are",
        "unitId": "ji-g3s1-u3",
        "en": "here you are",
        "zh": "给你",
        "phonetic": "",
        "emoji": "🦋",
        "syllables": [
          "he",
          "re",
          "you",
          "are"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g3s1-u3-house",
        "unitId": "ji-g3s1-u3",
        "en": "house",
        "zh": "住宅；家庭",
        "phonetic": "/haʊs/",
        "emoji": "🦋",
        "syllables": [
          "hou",
          "se"
        ],
        "tricky": "ou"
      },
      {
        "id": "ji-g3s1-u3-light",
        "unitId": "ji-g3s1-u3",
        "en": "light",
        "zh": "灯；光；轻的",
        "phonetic": "/laɪt/",
        "emoji": "🦋",
        "syllables": [
          "lig",
          "ht"
        ],
        "tricky": "igh"
      },
      {
        "id": "ji-g3s1-u3-like",
        "unitId": "ji-g3s1-u3",
        "en": "like",
        "zh": "喜欢；想",
        "phonetic": "/laɪk/",
        "emoji": "🦋",
        "syllables": [
          "li",
          "ke"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s1-u3-milk",
        "unitId": "ji-g3s1-u3",
        "en": "milk",
        "zh": "牛奶；乳状物",
        "phonetic": "/mɪlk/",
        "emoji": "🧃",
        "syllables": [
          "mi",
          "lk"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s1-u3-night",
        "unitId": "ji-g3s1-u3",
        "en": "night",
        "zh": "夜晚；晚上",
        "phonetic": "/naɪt/",
        "emoji": "🌙",
        "syllables": [
          "nig",
          "ht"
        ],
        "tricky": "igh"
      },
      {
        "id": "ji-g3s1-u3-nose",
        "unitId": "ji-g3s1-u3",
        "en": "nose",
        "zh": "鼻子",
        "phonetic": "/noʊz/",
        "emoji": "😊",
        "syllables": [
          "no",
          "se"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g3s1-u3-now",
        "unitId": "ji-g3s1-u3",
        "en": "now",
        "zh": "现在；如今",
        "phonetic": "/naʊ/",
        "emoji": "🦋",
        "syllables": [
          "n",
          "ow"
        ],
        "tricky": "ow"
      },
      {
        "id": "ji-g3s1-u3-oh",
        "unitId": "ji-g3s1-u3",
        "en": "oh",
        "zh": "哦；哎呀",
        "phonetic": "/oʊ/",
        "emoji": "🦋",
        "syllables": [
          "oh"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g3s1-u3-open",
        "unitId": "ji-g3s1-u3",
        "en": "open",
        "zh": "公开的；敞开的",
        "phonetic": "/ˈoʊpən/",
        "emoji": "🦋",
        "syllables": [
          "op",
          "en"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g3s1-u3-orange",
        "unitId": "ji-g3s1-u3",
        "en": "orange",
        "zh": "橙色；橙子",
        "phonetic": "/ˈɔrɪndʒ/",
        "emoji": "🟧",
        "syllables": [
          "ora",
          "nge"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g3s1-u3-phew",
        "unitId": "ji-g3s1-u3",
        "en": "phew",
        "zh": "唷；咂舌头",
        "phonetic": "/fjuː/",
        "emoji": "🦋",
        "syllables": [
          "ph",
          "ew"
        ],
        "tricky": "ph"
      },
      {
        "id": "ji-g3s1-u3-pink",
        "unitId": "ji-g3s1-u3",
        "en": "pink",
        "zh": "粉色；粉红色",
        "phonetic": "/pɪŋk/",
        "emoji": "🌈",
        "syllables": [
          "pi",
          "nk"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s1-u3-plane",
        "unitId": "ji-g3s1-u3",
        "en": "plane",
        "zh": "飞机；平面",
        "phonetic": "/pleɪn/",
        "emoji": "✈️",
        "syllables": [
          "pla",
          "ne"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s1-u3-please",
        "unitId": "ji-g3s1-u3",
        "en": "please",
        "zh": "请；使喜欢",
        "phonetic": "/pliːz/",
        "emoji": "🦋",
        "syllables": [
          "plea",
          "se"
        ],
        "tricky": "ea"
      },
      {
        "id": "ji-g3s1-u3-purple",
        "unitId": "ji-g3s1-u3",
        "en": "purple",
        "zh": "紫色",
        "phonetic": "/ˈpɜːrpl/",
        "emoji": "🌈",
        "syllables": [
          "purp",
          "le"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g3s1-u3-rainbow",
        "unitId": "ji-g3s1-u3",
        "en": "rainbow",
        "zh": "彩虹；五彩缤纷的排列",
        "phonetic": "/ˈreɪnboʊ/",
        "emoji": "🌈",
        "syllables": [
          "ra",
          "in",
          "bow"
        ],
        "tricky": "ai"
      },
      {
        "id": "ji-g3s1-u3-red",
        "unitId": "ji-g3s1-u3",
        "en": "red",
        "zh": "红色",
        "phonetic": "/red/",
        "emoji": "🟥",
        "syllables": [
          "r",
          "ed"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g3s1-u3-too",
        "unitId": "ji-g3s1-u3",
        "en": "too",
        "zh": "也；太",
        "phonetic": "/tuː/",
        "emoji": "🦋",
        "syllables": [
          "t",
          "oo"
        ],
        "tricky": "oo"
      },
      {
        "id": "ji-g3s1-u3-white",
        "unitId": "ji-g3s1-u3",
        "en": "white",
        "zh": "白色",
        "phonetic": "/waɪt/",
        "emoji": "⬜",
        "syllables": [
          "whi",
          "te"
        ],
        "tricky": "wh"
      },
      {
        "id": "ji-g3s1-u3-wizard",
        "unitId": "ji-g3s1-u3",
        "en": "wizard",
        "zh": "男巫；术士",
        "phonetic": "/ˈwɪzərd/",
        "emoji": "🦋",
        "syllables": [
          "wi",
          "zard"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s1-u3-wow",
        "unitId": "ji-g3s1-u3",
        "en": "wow",
        "zh": "哇；太棒了",
        "phonetic": "/waʊ/",
        "emoji": "🦋",
        "syllables": [
          "w",
          "ow"
        ],
        "tricky": "ow"
      },
      {
        "id": "ji-g3s1-u3-yellow",
        "unitId": "ji-g3s1-u3",
        "en": "yellow",
        "zh": "黄色",
        "phonetic": "/ˈjeloʊ/",
        "emoji": "🟨",
        "syllables": [
          "yell",
          "ow"
        ],
        "tricky": "e"
      }
    ]
  },
  {
    "id": "ji-g3s1-u4",
    "edition": "joinin",
    "grade": "g3s1",
    "gradeLabel": "三年级上册",
    "unitLabel": "Unit 4",
    "title": "书包小文具",
    "icon": "✏️",
    "themeColor": "#A55EEA",
    "bossSkin": "boss_octo",
    "bossName": "深海章鱼机甲王",
    "sticker": {
      "id": "st-ji-g3s1-u4",
      "name": "文具大管家",
      "icon": "✏️",
      "desc": "攻克 Join In 三年级上册 Unit 4《书包小文具》解锁"
    },
    "words": [
      {
        "id": "ji-g3s1-u4-book",
        "unitId": "ji-g3s1-u4",
        "en": "book",
        "zh": "书",
        "phonetic": "/bʊk/",
        "emoji": "📖",
        "syllables": [
          "bo",
          "ok"
        ],
        "tricky": "oo"
      },
      {
        "id": "ji-g3s1-u4-eraser",
        "unitId": "ji-g3s1-u4",
        "en": "eraser",
        "zh": "橡皮",
        "phonetic": "/ɪˈreɪsər/",
        "emoji": "🧽",
        "syllables": [
          "era",
          "ser"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g3s1-u4-hooray",
        "unitId": "ji-g3s1-u4",
        "en": "hooray",
        "zh": "好哇；万岁",
        "phonetic": "/huˈreɪ/",
        "emoji": "😄",
        "syllables": [
          "hoo",
          "ray"
        ],
        "tricky": "oor"
      },
      {
        "id": "ji-g3s1-u4-pen",
        "unitId": "ji-g3s1-u4",
        "en": "pen",
        "zh": "钢笔",
        "phonetic": "/pen/",
        "emoji": "✏️",
        "syllables": [
          "p",
          "en"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g3s1-u4-pencil",
        "unitId": "ji-g3s1-u4",
        "en": "pencil",
        "zh": "铅笔",
        "phonetic": "/ˈpensl/",
        "emoji": "✏️",
        "syllables": [
          "penc",
          "il"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g3s1-u4-pencil-case",
        "unitId": "ji-g3s1-u4",
        "en": "pencil case",
        "zh": "铅笔盒",
        "phonetic": "/ˈpensl keɪs/",
        "emoji": "✏️",
        "syllables": [
          "penc",
          "il",
          "ca",
          "se"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g3s1-u4-put",
        "unitId": "ji-g3s1-u4",
        "en": "put",
        "zh": "掷；笨蛋",
        "phonetic": "/pʊt/",
        "emoji": "✏️",
        "syllables": [
          "p",
          "ut"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g3s1-u4-queen",
        "unitId": "ji-g3s1-u4",
        "en": "queen",
        "zh": "女王；王后",
        "phonetic": "/kwiːn/",
        "emoji": "✏️",
        "syllables": [
          "que",
          "en"
        ],
        "tricky": "qu"
      },
      {
        "id": "ji-g3s1-u4-rabbit",
        "unitId": "ji-g3s1-u4",
        "en": "rabbit",
        "zh": "兔子；野兔",
        "phonetic": "/ˈræbɪt/",
        "emoji": "🐰",
        "syllables": [
          "rabb",
          "it"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s1-u4-rubber",
        "unitId": "ji-g3s1-u4",
        "en": "rubber",
        "zh": "橡胶；橡皮",
        "phonetic": "/ˈrʌbər/",
        "emoji": "🧽",
        "syllables": [
          "rubb",
          "er"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g3s1-u4-ruler",
        "unitId": "ji-g3s1-u4",
        "en": "ruler",
        "zh": "尺子",
        "phonetic": "/ˈruːlər/",
        "emoji": "📏",
        "syllables": [
          "ru",
          "ler"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g3s1-u4-schoolbag",
        "unitId": "ji-g3s1-u4",
        "en": "schoolbag",
        "zh": "书包",
        "phonetic": "/ˈskuːlˌbæɡ/",
        "emoji": "✏️",
        "syllables": [
          "sch",
          "ool",
          "bag"
        ],
        "tricky": "ch"
      },
      {
        "id": "ji-g3s1-u4-see",
        "unitId": "ji-g3s1-u4",
        "en": "see",
        "zh": "看；看见",
        "phonetic": "/siː/",
        "emoji": "✏️",
        "syllables": [
          "s",
          "ee"
        ],
        "tricky": "ee"
      },
      {
        "id": "ji-g3s1-u4-skipping-rope",
        "unitId": "ji-g3s1-u4",
        "en": "skipping rope",
        "zh": "跳绳",
        "phonetic": "",
        "emoji": "✏️",
        "syllables": [
          "sk",
          "ipp",
          "ing",
          "ro",
          "pe"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s1-u4-star",
        "unitId": "ji-g3s1-u4",
        "en": "star",
        "zh": "星星；明星",
        "phonetic": "/stɑːr/",
        "emoji": "⭐",
        "syllables": [
          "st",
          "ar"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s1-u4-table",
        "unitId": "ji-g3s1-u4",
        "en": "table",
        "zh": "桌子；表格",
        "phonetic": "/ˈteɪbl/",
        "emoji": "🛋️",
        "syllables": [
          "tab",
          "le"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s1-u4-tomorrow",
        "unitId": "ji-g3s1-u4",
        "en": "tomorrow",
        "zh": "明天；未来",
        "phonetic": "/təˈmɑːroʊ/",
        "emoji": "✏️",
        "syllables": [
          "to",
          "morr",
          "ow"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g3s1-u4-tv",
        "unitId": "ji-g3s1-u4",
        "en": "TV",
        "zh": "电视",
        "phonetic": "/ˌtiː ˈviː/",
        "emoji": "🎬",
        "syllables": [
          "TV"
        ],
        "tricky": "T"
      }
    ]
  },
  {
    "id": "ji-g3s1-u5",
    "edition": "joinin",
    "grade": "g3s1",
    "gradeLabel": "三年级上册",
    "unitLabel": "Unit 5",
    "title": "快乐生日会",
    "icon": "🎂",
    "themeColor": "#00D2D3",
    "bossSkin": "boss_dino",
    "bossName": "积木暴龙霸王",
    "sticker": {
      "id": "st-ji-g3s1-u5",
      "name": "派对小主人",
      "icon": "🎂",
      "desc": "攻克 Join In 三年级上册 Unit 5《快乐生日会》解锁"
    },
    "words": [
      {
        "id": "ji-g3s1-u5-abracadabra",
        "unitId": "ji-g3s1-u5",
        "en": "abracadabra",
        "zh": "魔法咒语；变！",
        "phonetic": "/ˌæbrəkəˈdæbrə/",
        "emoji": "🎂",
        "syllables": [
          "abr",
          "aca",
          "dabra"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s1-u5-banana",
        "unitId": "ji-g3s1-u5",
        "en": "banana",
        "zh": "香蕉；喜剧演员",
        "phonetic": "/bəˈnænə/",
        "emoji": "🍌",
        "syllables": [
          "ba",
          "na",
          "na"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s1-u5-birthday",
        "unitId": "ji-g3s1-u5",
        "en": "birthday",
        "zh": "生日；诞辰",
        "phonetic": "/ˈbɜːrθdeɪ/",
        "emoji": "🎉",
        "syllables": [
          "bi",
          "rth",
          "day"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s1-u5-cake",
        "unitId": "ji-g3s1-u5",
        "en": "cake",
        "zh": "蛋糕；块状物",
        "phonetic": "/keɪk/",
        "emoji": "🍔",
        "syllables": [
          "ca",
          "ke"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s1-u5-can",
        "unitId": "ji-g3s1-u5",
        "en": "can",
        "zh": "能；能够",
        "phonetic": "/kən/",
        "emoji": "🎂",
        "syllables": [
          "c",
          "an"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s1-u5-cap",
        "unitId": "ji-g3s1-u5",
        "en": "cap",
        "zh": "盖；帽子",
        "phonetic": "/kæp/",
        "emoji": "🧢",
        "syllables": [
          "c",
          "ap"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s1-u5-card",
        "unitId": "ji-g3s1-u5",
        "en": "card",
        "zh": "卡片；纸牌",
        "phonetic": "/kɑːrd/",
        "emoji": "🎂",
        "syllables": [
          "ca",
          "rd"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s1-u5-catch",
        "unitId": "ji-g3s1-u5",
        "en": "catch",
        "zh": "捕捉；捕获物",
        "phonetic": "/kætʃ/",
        "emoji": "🎂",
        "syllables": [
          "cat",
          "ch"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s1-u5-chocolate",
        "unitId": "ji-g3s1-u5",
        "en": "chocolate",
        "zh": "巧克力；巧克力糖",
        "phonetic": "/ˈtʃɔːklət/",
        "emoji": "🍬",
        "syllables": [
          "cho",
          "co",
          "late"
        ],
        "tricky": "ch"
      },
      {
        "id": "ji-g3s1-u5-christmas",
        "unitId": "ji-g3s1-u5",
        "en": "Christmas",
        "zh": "圣诞节",
        "phonetic": "/ˈkrɪsməs/",
        "emoji": "🎉",
        "syllables": [
          "Chr",
          "ist",
          "mas"
        ],
        "tricky": "Ch"
      },
      {
        "id": "ji-g3s1-u5-day",
        "unitId": "ji-g3s1-u5",
        "en": "day",
        "zh": "一天；时期",
        "phonetic": "/deɪ/",
        "emoji": "📅",
        "syllables": [
          "d",
          "ay"
        ],
        "tricky": "ay"
      },
      {
        "id": "ji-g3s1-u5-happy",
        "unitId": "ji-g3s1-u5",
        "en": "happy",
        "zh": "幸福的；高兴的",
        "phonetic": "/ˈhæpi/",
        "emoji": "😄",
        "syllables": [
          "hap",
          "py"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s1-u5-happy-birthday",
        "unitId": "ji-g3s1-u5",
        "en": "Happy birthday!",
        "zh": "生日快乐！",
        "phonetic": "",
        "emoji": "🎉",
        "syllables": [
          "Hap",
          "py",
          "birthday!"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s1-u5-happy-new-year",
        "unitId": "ji-g3s1-u5",
        "en": "Happy New Year!",
        "zh": "新年快乐！",
        "phonetic": "",
        "emoji": "📅",
        "syllables": [
          "Hap",
          "py",
          "New",
          "Year!"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s1-u5-have",
        "unitId": "ji-g3s1-u5",
        "en": "have",
        "zh": "已经；有",
        "phonetic": "/həv/",
        "emoji": "🎂",
        "syllables": [
          "ha",
          "ve"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s1-u5-hip-hip-hooray",
        "unitId": "ji-g3s1-u5",
        "en": "hip, hip, hooray!",
        "zh": "好哇！太棒了！",
        "phonetic": "",
        "emoji": "😄",
        "syllables": [
          "h",
          "ip,",
          "h",
          "ip,",
          "hooray!"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s1-u5-into",
        "unitId": "ji-g3s1-u5",
        "en": "into",
        "zh": "到…里；深入…之中",
        "phonetic": "/ˈɪntə/",
        "emoji": "🎂",
        "syllables": [
          "in",
          "to"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s1-u5-lovely",
        "unitId": "ji-g3s1-u5",
        "en": "lovely",
        "zh": "可爱的；令人愉快的",
        "phonetic": "/ˈlʌvli/",
        "emoji": "🎂",
        "syllables": [
          "lo",
          "ve",
          "ly"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g3s1-u5-mouse",
        "unitId": "ji-g3s1-u5",
        "en": "mouse",
        "zh": "老鼠；鼠标",
        "phonetic": "/maʊs/",
        "emoji": "🐭",
        "syllables": [
          "mou",
          "se"
        ],
        "tricky": "ou"
      },
      {
        "id": "ji-g3s1-u5-new-year-s-day",
        "unitId": "ji-g3s1-u5",
        "en": "New Year's Day",
        "zh": "元旦",
        "phonetic": "",
        "emoji": "📅",
        "syllables": [
          "New",
          "Year's",
          "Day"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g3s1-u5-old",
        "unitId": "ji-g3s1-u5",
        "en": "old",
        "zh": "老的；旧的",
        "phonetic": "/oʊld/",
        "emoji": "🎂",
        "syllables": [
          "o",
          "ld"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g3s1-u5-ouch",
        "unitId": "ji-g3s1-u5",
        "en": "ouch",
        "zh": "扣环；哎哟",
        "phonetic": "/aʊtʃ/",
        "emoji": "🎂",
        "syllables": [
          "ou",
          "ch"
        ],
        "tricky": "ou"
      },
      {
        "id": "ji-g3s1-u5-party",
        "unitId": "ji-g3s1-u5",
        "en": "party",
        "zh": "政党；党派",
        "phonetic": "/ˈpɑːrti/",
        "emoji": "🎉",
        "syllables": [
          "par",
          "ty"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s1-u5-pizza",
        "unitId": "ji-g3s1-u5",
        "en": "pizza",
        "zh": "比萨饼",
        "phonetic": "/ˈpiːtsə/",
        "emoji": "🎂",
        "syllables": [
          "piz",
          "za"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s1-u5-quick",
        "unitId": "ji-g3s1-u5",
        "en": "quick",
        "zh": "核心；伤口的嫩肉",
        "phonetic": "/kwɪk/",
        "emoji": "🎂",
        "syllables": [
          "qui",
          "ck"
        ],
        "tricky": "qu"
      },
      {
        "id": "ji-g3s1-u5-run",
        "unitId": "ji-g3s1-u5",
        "en": "run",
        "zh": "奔跑；赛跑",
        "phonetic": "/rʌn/",
        "emoji": "🏃",
        "syllables": [
          "r",
          "un"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g3s1-u5-snake",
        "unitId": "ji-g3s1-u5",
        "en": "snake",
        "zh": "蛇；阴险的人",
        "phonetic": "/sneɪk/",
        "emoji": "🎂",
        "syllables": [
          "sna",
          "ke"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s1-u5-take-off",
        "unitId": "ji-g3s1-u5",
        "en": "take off",
        "zh": "起飞；出去",
        "phonetic": "/ˈteɪk ɔːf/",
        "emoji": "🎂",
        "syllables": [
          "ta",
          "ke",
          "off"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s1-u5-tea",
        "unitId": "ji-g3s1-u5",
        "en": "tea",
        "zh": "茶",
        "phonetic": "/tiː/",
        "emoji": "🧃",
        "syllables": [
          "t",
          "ea"
        ],
        "tricky": "ea"
      },
      {
        "id": "ji-g3s1-u5-there",
        "unitId": "ji-g3s1-u5",
        "en": "there",
        "zh": "那里",
        "phonetic": "/ðer/",
        "emoji": "🎂",
        "syllables": [
          "the",
          "re"
        ],
        "tricky": "th"
      },
      {
        "id": "ji-g3s1-u5-thirsty",
        "unitId": "ji-g3s1-u5",
        "en": "thirsty",
        "zh": "口渴的；口干的",
        "phonetic": "/ˈθɜːrsti/",
        "emoji": "🎂",
        "syllables": [
          "th",
          "ir",
          "sty"
        ],
        "tricky": "th"
      },
      {
        "id": "ji-g3s1-u5-throw",
        "unitId": "ji-g3s1-u5",
        "en": "throw",
        "zh": "投掷；冒险",
        "phonetic": "/θroʊ/",
        "emoji": "🎂",
        "syllables": [
          "thr",
          "ow"
        ],
        "tricky": "th"
      },
      {
        "id": "ji-g3s1-u5-tree",
        "unitId": "ji-g3s1-u5",
        "en": "tree",
        "zh": "树；木料",
        "phonetic": "/triː/",
        "emoji": "🌸",
        "syllables": [
          "tr",
          "ee"
        ],
        "tricky": "ee"
      },
      {
        "id": "ji-g3s1-u5-ufo",
        "unitId": "ji-g3s1-u5",
        "en": "UFO",
        "zh": "不明飞行物",
        "phonetic": "/ˌjuː ef ˈoʊˌˈjuːfoʊ/",
        "emoji": "🎂",
        "syllables": [
          "U",
          "FO"
        ],
        "tricky": "U"
      },
      {
        "id": "ji-g3s1-u5-vegetable",
        "unitId": "ji-g3s1-u5",
        "en": "vegetable",
        "zh": "蔬菜；植物",
        "phonetic": "/ˈvedʒtəbl/",
        "emoji": "🥗",
        "syllables": [
          "ve",
          "ge",
          "table"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g3s1-u5-warning",
        "unitId": "ji-g3s1-u5",
        "en": "warning",
        "zh": "警告；预兆",
        "phonetic": "/ˈwɔːrnɪŋ/",
        "emoji": "🎂",
        "syllables": [
          "wa",
          "rn",
          "ing"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s1-u5-water",
        "unitId": "ji-g3s1-u5",
        "en": "water",
        "zh": "水；海水",
        "phonetic": "/ˈwɔːtər/",
        "emoji": "🧃",
        "syllables": [
          "wa",
          "ter"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s1-u5-welcome",
        "unitId": "ji-g3s1-u5",
        "en": "welcome",
        "zh": "欢迎；受欢迎的",
        "phonetic": "/ˈwelkəm/",
        "emoji": "🎂",
        "syllables": [
          "welc",
          "o",
          "me"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g3s1-u5-wham",
        "unitId": "ji-g3s1-u5",
        "en": "wham",
        "zh": "重打声；重打",
        "phonetic": "/wæm/",
        "emoji": "🎂",
        "syllables": [
          "wh",
          "am"
        ],
        "tricky": "wh"
      },
      {
        "id": "ji-g3s1-u5-x-ray",
        "unitId": "ji-g3s1-u5",
        "en": "X-ray",
        "zh": "X光；透视检查",
        "phonetic": "/ˈeks reɪ/",
        "emoji": "🎂",
        "syllables": [
          "X-ray"
        ],
        "tricky": "ay"
      },
      {
        "id": "ji-g3s1-u5-year",
        "unitId": "ji-g3s1-u5",
        "en": "year",
        "zh": "年",
        "phonetic": "/jɪr/",
        "emoji": "📅",
        "syllables": [
          "ye",
          "ar"
        ],
        "tricky": "ear"
      },
      {
        "id": "ji-g3s1-u5-yoyo",
        "unitId": "ji-g3s1-u5",
        "en": "yoyo",
        "zh": "摇摇乐；溜溜球",
        "phonetic": "/'jəu/",
        "emoji": "🎂",
        "syllables": [
          "yo",
          "yo"
        ],
        "tricky": "oy"
      },
      {
        "id": "ji-g3s1-u5-yummy",
        "unitId": "ji-g3s1-u5",
        "en": "yummy",
        "zh": "美味的东西；令人喜爱的东西",
        "phonetic": "/ˈjʌmi/",
        "emoji": "🎂",
        "syllables": [
          "yum",
          "my"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g3s1-u5-zebra",
        "unitId": "ji-g3s1-u5",
        "en": "zebra",
        "zh": "斑马；有斑纹的",
        "phonetic": "/ˈziːbrə/",
        "emoji": "🎂",
        "syllables": [
          "zeb",
          "ra"
        ],
        "tricky": "e"
      }
    ]
  },
  {
    "id": "ji-g3s1-u6",
    "edition": "joinin",
    "grade": "g3s1",
    "gradeLabel": "三年级上册",
    "unitLabel": "Unit 6",
    "title": "课堂动起来",
    "icon": "🪑",
    "themeColor": "#FF9FF3",
    "bossSkin": "boss_dj",
    "bossName": "DJ 墨水大魔王",
    "sticker": {
      "id": "st-ji-g3s1-u6",
      "name": "活力小班长",
      "icon": "🪑",
      "desc": "攻克 Join In 三年级上册 Unit 6《课堂动起来》解锁"
    },
    "words": [
      {
        "id": "ji-g3s1-u6-all-right",
        "unitId": "ji-g3s1-u6",
        "en": "all right",
        "zh": "好吧；行",
        "phonetic": "/ɔːl raɪt/",
        "emoji": "🪑",
        "syllables": [
          "all",
          "rig",
          "ht"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s1-u6-blackboard",
        "unitId": "ji-g3s1-u6",
        "en": "blackboard",
        "zh": "黑板",
        "phonetic": "/ˈblækbɔːrd/",
        "emoji": "🏫",
        "syllables": [
          "bla",
          "ckb",
          "oard"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s1-u6-board",
        "unitId": "ji-g3s1-u6",
        "en": "board",
        "zh": "木板；黑板",
        "phonetic": "/bɔːrd/",
        "emoji": "🪑",
        "syllables": [
          "boa",
          "rd"
        ],
        "tricky": "oa"
      },
      {
        "id": "ji-g3s1-u6-chair",
        "unitId": "ji-g3s1-u6",
        "en": "chair",
        "zh": "椅子",
        "phonetic": "/tʃer/",
        "emoji": "🏫",
        "syllables": [
          "cha",
          "ir"
        ],
        "tricky": "ch"
      },
      {
        "id": "ji-g3s1-u6-classroom",
        "unitId": "ji-g3s1-u6",
        "en": "classroom",
        "zh": "教室",
        "phonetic": "/ˈklæsruːm/",
        "emoji": "🏫",
        "syllables": [
          "cla",
          "ssr",
          "oom"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s1-u6-cut-out",
        "unitId": "ji-g3s1-u6",
        "en": "cut out",
        "zh": "剪下；裁剪",
        "phonetic": "/ˈkʌt aʊt/",
        "emoji": "🪑",
        "syllables": [
          "cut",
          "out"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g3s1-u6-desk",
        "unitId": "ji-g3s1-u6",
        "en": "desk",
        "zh": "书桌",
        "phonetic": "/desk/",
        "emoji": "🏫",
        "syllables": [
          "de",
          "sk"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g3s1-u6-floor",
        "unitId": "ji-g3s1-u6",
        "en": "floor",
        "zh": "地板；地面",
        "phonetic": "/flɔːr/",
        "emoji": "🪑",
        "syllables": [
          "flo",
          "or"
        ],
        "tricky": "oor"
      },
      {
        "id": "ji-g3s1-u6-letter",
        "unitId": "ji-g3s1-u6",
        "en": "letter",
        "zh": "信；字母",
        "phonetic": "/ˈletər/",
        "emoji": "🪑",
        "syllables": [
          "lett",
          "er"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g3s1-u6-next-time",
        "unitId": "ji-g3s1-u6",
        "en": "next time",
        "zh": "下一次",
        "phonetic": "",
        "emoji": "⏰",
        "syllables": [
          "ne",
          "xt",
          "ti",
          "me"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g3s1-u6-whiteboard",
        "unitId": "ji-g3s1-u6",
        "en": "whiteboard",
        "zh": "白色书写板",
        "phonetic": "/ˈwaɪtbɔːrd/",
        "emoji": "🪑",
        "syllables": [
          "whi",
          "te",
          "board"
        ],
        "tricky": "wh"
      },
      {
        "id": "ji-g3s1-u6-window",
        "unitId": "ji-g3s1-u6",
        "en": "window",
        "zh": "窗；窗口",
        "phonetic": "/ˈwɪndoʊ/",
        "emoji": "🪑",
        "syllables": [
          "wind",
          "ow"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s1-u6-with",
        "unitId": "ji-g3s1-u6",
        "en": "with",
        "zh": "和……一起",
        "phonetic": "/wɪð/",
        "emoji": "🪑",
        "syllables": [
          "wi",
          "th"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s1-u6-won-t",
        "unitId": "ji-g3s1-u6",
        "en": "won't",
        "zh": "厌恶；不能容忍",
        "phonetic": "",
        "emoji": "🪑",
        "syllables": [
          "won't"
        ],
        "tricky": "o"
      }
    ]
  },
  {
    "id": "ji-g3s1-u7",
    "edition": "joinin",
    "grade": "g3s1",
    "gradeLabel": "三年级上册",
    "unitLabel": "拓展篇",
    "title": "拓展小乐园",
    "icon": "🎄",
    "themeColor": "#F368E0",
    "bossSkin": "boss_octo",
    "bossName": "深海章鱼机甲王",
    "sticker": {
      "id": "st-ji-g3s1-u7",
      "name": "节日小达人",
      "icon": "🎄",
      "desc": "攻克 Join In 三年级上册 拓展篇《拓展小乐园》解锁"
    },
    "words": [
      {
        "id": "ji-g3s1-u7-along",
        "unitId": "ji-g3s1-u7",
        "en": "along",
        "zh": "沿着；顺着",
        "phonetic": "/əˈlɔːŋ/",
        "emoji": "🎄",
        "syllables": [
          "alo",
          "ng"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s1-u7-argentina",
        "unitId": "ji-g3s1-u7",
        "en": "Argentina",
        "zh": "阿根廷",
        "phonetic": "/ˌɑːrdʒənˈtiːnə/",
        "emoji": "🎄",
        "syllables": [
          "Arg",
          "ent",
          "ina"
        ],
        "tricky": "A"
      },
      {
        "id": "ji-g3s1-u7-brazil",
        "unitId": "ji-g3s1-u7",
        "en": "Brazil",
        "zh": "巴西",
        "phonetic": "/brəˈzɪl/",
        "emoji": "🎄",
        "syllables": [
          "Bra",
          "zil"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s1-u7-cardboard",
        "unitId": "ji-g3s1-u7",
        "en": "cardboard",
        "zh": "硬纸板",
        "phonetic": "/ˈkɑːrdbɔːrd/",
        "emoji": "🎄",
        "syllables": [
          "car",
          "dbo",
          "ard"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s1-u7-croak",
        "unitId": "ji-g3s1-u7",
        "en": "croak",
        "zh": "呱呱叫(青蛙)",
        "phonetic": "/kroʊk/",
        "emoji": "🎄",
        "syllables": [
          "cro",
          "ak"
        ],
        "tricky": "oa"
      },
      {
        "id": "ji-g3s1-u7-dotted-line",
        "unitId": "ji-g3s1-u7",
        "en": "dotted line",
        "zh": "虚线",
        "phonetic": "",
        "emoji": "🎄",
        "syllables": [
          "dott",
          "ed",
          "li",
          "ne"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g3s1-u7-father-christmas",
        "unitId": "ji-g3s1-u7",
        "en": "Father Christmas",
        "zh": "圣诞老人",
        "phonetic": "",
        "emoji": "🎉",
        "syllables": [
          "Fath",
          "er",
          "Chr",
          "ist",
          "mas"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s1-u7-favourite",
        "unitId": "ji-g3s1-u7",
        "en": "favourite",
        "zh": "最喜欢的",
        "phonetic": "/ˈfeɪvərɪt/",
        "emoji": "🎄",
        "syllables": [
          "fa",
          "vou",
          "rite"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s1-u7-from",
        "unitId": "ji-g3s1-u7",
        "en": "from",
        "zh": "来自；从",
        "phonetic": "/frəm/",
        "emoji": "🎄",
        "syllables": [
          "fr",
          "om"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g3s1-u7-glue",
        "unitId": "ji-g3s1-u7",
        "en": "glue",
        "zh": "胶；各种胶合物",
        "phonetic": "/ɡluː/",
        "emoji": "🎄",
        "syllables": [
          "gl",
          "ue"
        ],
        "tricky": "ue"
      },
      {
        "id": "ji-g3s1-u7-great-britain",
        "unitId": "ji-g3s1-u7",
        "en": "Great Britain",
        "zh": "大不列颠",
        "phonetic": "",
        "emoji": "🎄",
        "syllables": [
          "Gre",
          "at",
          "Br",
          "it",
          "ain"
        ],
        "tricky": "ea"
      },
      {
        "id": "ji-g3s1-u7-italy",
        "unitId": "ji-g3s1-u7",
        "en": "Italy",
        "zh": "意大利",
        "phonetic": "/ˈɪtəli/",
        "emoji": "🎄",
        "syllables": [
          "Ita",
          "ly"
        ],
        "tricky": "I"
      },
      {
        "id": "ji-g3s1-u7-lots-of",
        "unitId": "ji-g3s1-u7",
        "en": "lots of",
        "zh": "许多；很多",
        "phonetic": "",
        "emoji": "🎄",
        "syllables": [
          "lo",
          "ts",
          "of"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g3s1-u7-merry-christmas",
        "unitId": "ji-g3s1-u7",
        "en": "Merry Christmas",
        "zh": "圣诞快乐",
        "phonetic": "",
        "emoji": "🎉",
        "syllables": [
          "Mer",
          "ry",
          "Chr",
          "ist",
          "mas"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g3s1-u7-photo",
        "unitId": "ji-g3s1-u7",
        "en": "photo",
        "zh": "照片",
        "phonetic": "/ˈfoʊtoʊ/",
        "emoji": "🎬",
        "syllables": [
          "pho",
          "to"
        ],
        "tricky": "ph"
      },
      {
        "id": "ji-g3s1-u7-puzzle",
        "unitId": "ji-g3s1-u7",
        "en": "puzzle",
        "zh": "谜题；拼图",
        "phonetic": "/ˈpʌzl/",
        "emoji": "🎄",
        "syllables": [
          "puzz",
          "le"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g3s1-u7-right",
        "unitId": "ji-g3s1-u7",
        "en": "right",
        "zh": "右；正确的",
        "phonetic": "/raɪt/",
        "emoji": "🎄",
        "syllables": [
          "rig",
          "ht"
        ],
        "tricky": "igh"
      },
      {
        "id": "ji-g3s1-u7-scissors",
        "unitId": "ji-g3s1-u7",
        "en": "scissors",
        "zh": "剪刀；剪式跳法",
        "phonetic": "/ˈsɪzərz/",
        "emoji": "🎄",
        "syllables": [
          "sc",
          "iss",
          "ors"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s1-u7-stick",
        "unitId": "ji-g3s1-u7",
        "en": "stick",
        "zh": "棍；手杖",
        "phonetic": "/stɪk/",
        "emoji": "🎄",
        "syllables": [
          "sti",
          "ck"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s1-u7-stocking",
        "unitId": "ji-g3s1-u7",
        "en": "stocking",
        "zh": "长袜",
        "phonetic": "/ˈstɑːkɪŋ/",
        "emoji": "🎄",
        "syllables": [
          "st",
          "ock",
          "ing"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g3s1-u7-that",
        "unitId": "ji-g3s1-u7",
        "en": "that",
        "zh": "那；那个",
        "phonetic": "/ðæt/",
        "emoji": "🎄",
        "syllables": [
          "th",
          "at"
        ],
        "tricky": "th"
      },
      {
        "id": "ji-g3s1-u7-that-s",
        "unitId": "ji-g3s1-u7",
        "en": "that's",
        "zh": "那是",
        "phonetic": "",
        "emoji": "🎄",
        "syllables": [
          "that's"
        ],
        "tricky": "th"
      },
      {
        "id": "ji-g3s1-u7-that-is",
        "unitId": "ji-g3s1-u7",
        "en": "that is",
        "zh": "即；用于纠正之前说过的内容",
        "phonetic": "",
        "emoji": "🎄",
        "syllables": [
          "th",
          "at",
          "is"
        ],
        "tricky": "th"
      },
      {
        "id": "ji-g3s1-u7-wrap",
        "unitId": "ji-g3s1-u7",
        "en": "wrap",
        "zh": "外套；围巾",
        "phonetic": "/ræp/",
        "emoji": "🎄",
        "syllables": [
          "wr",
          "ap"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s1-u7-wrapping-paper",
        "unitId": "ji-g3s1-u7",
        "en": "wrapping paper",
        "zh": "彩色包装纸",
        "phonetic": "",
        "emoji": "🎄",
        "syllables": [
          "wr",
          "app",
          "ing",
          "pa",
          "per"
        ],
        "tricky": "a"
      }
    ]
  },
  {
    "id": "ji-g3s2-u0",
    "edition": "joinin",
    "grade": "g3s2",
    "gradeLabel": "三年级下册",
    "unitLabel": "Starter",
    "title": "早安活力操",
    "icon": "💃",
    "themeColor": "#FF9F43",
    "bossSkin": "boss_dino",
    "bossName": "积木暴龙霸王",
    "sticker": {
      "id": "st-ji-g3s2-u0",
      "name": "元气小明星",
      "icon": "💃",
      "desc": "攻克 Join In 三年级下册 Starter《早安活力操》解锁"
    },
    "words": [
      {
        "id": "ji-g3s2-u0-afternoon",
        "unitId": "ji-g3s2-u0",
        "en": "afternoon",
        "zh": "午后；下午",
        "phonetic": "/ˌæftərˈnuːn/",
        "emoji": "💃",
        "syllables": [
          "aft",
          "ern",
          "oon"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s2-u0-arm",
        "unitId": "ji-g3s2-u0",
        "en": "arm",
        "zh": "手臂",
        "phonetic": "/ɑːrm/",
        "emoji": "😊",
        "syllables": [
          "a",
          "rm"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s2-u0-australia",
        "unitId": "ji-g3s2-u0",
        "en": "Australia",
        "zh": "澳大利亚",
        "phonetic": "/ɔːˈstreɪliə/",
        "emoji": "🌍",
        "syllables": [
          "Aust",
          "ra",
          "lia"
        ],
        "tricky": "Au"
      },
      {
        "id": "ji-g3s2-u0-back",
        "unitId": "ji-g3s2-u0",
        "en": "back",
        "zh": "后面；背部",
        "phonetic": "/bæk/",
        "emoji": "💃",
        "syllables": [
          "ba",
          "ck"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s2-u0-bend",
        "unitId": "ji-g3s2-u0",
        "en": "bend",
        "zh": "弯曲；使弯曲",
        "phonetic": "/bend/",
        "emoji": "💃",
        "syllables": [
          "be",
          "nd"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g3s2-u0-clap",
        "unitId": "ji-g3s2-u0",
        "en": "clap",
        "zh": "鼓掌；拍手声",
        "phonetic": "/klæp/",
        "emoji": "💃",
        "syllables": [
          "cl",
          "ap"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s2-u0-dance",
        "unitId": "ji-g3s2-u0",
        "en": "dance",
        "zh": "舞蹈；舞会",
        "phonetic": "/dæns/",
        "emoji": "💃",
        "syllables": [
          "dan",
          "ce"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s2-u0-evening",
        "unitId": "ji-g3s2-u0",
        "en": "evening",
        "zh": "晚上；傍晚",
        "phonetic": "/ˈiːvnɪŋ/",
        "emoji": "💃",
        "syllables": [
          "ev",
          "en",
          "ing"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g3s2-u0-game",
        "unitId": "ji-g3s2-u0",
        "en": "game",
        "zh": "游戏；比赛",
        "phonetic": "/ɡeɪm/",
        "emoji": "💃",
        "syllables": [
          "ga",
          "me"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s2-u0-hand",
        "unitId": "ji-g3s2-u0",
        "en": "hand",
        "zh": "手",
        "phonetic": "/hænd/",
        "emoji": "😊",
        "syllables": [
          "ha",
          "nd"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s2-u0-high",
        "unitId": "ji-g3s2-u0",
        "en": "high",
        "zh": "高水平；天空",
        "phonetic": "/haɪ/",
        "emoji": "💃",
        "syllables": [
          "hi",
          "gh"
        ],
        "tricky": "igh"
      },
      {
        "id": "ji-g3s2-u0-knee",
        "unitId": "ji-g3s2-u0",
        "en": "knee",
        "zh": "膝盖；膝",
        "phonetic": "/niː/",
        "emoji": "💃",
        "syllables": [
          "kn",
          "ee"
        ],
        "tricky": "ee"
      },
      {
        "id": "ji-g3s2-u0-leg",
        "unitId": "ji-g3s2-u0",
        "en": "leg",
        "zh": "腿",
        "phonetic": "/leɡ/",
        "emoji": "😊",
        "syllables": [
          "l",
          "eg"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g3s2-u0-shake",
        "unitId": "ji-g3s2-u0",
        "en": "shake",
        "zh": "摇动；哆嗦",
        "phonetic": "/ʃeɪk/",
        "emoji": "💃",
        "syllables": [
          "sha",
          "ke"
        ],
        "tricky": "sh"
      },
      {
        "id": "ji-g3s2-u0-stand",
        "unitId": "ji-g3s2-u0",
        "en": "stand",
        "zh": "站立；立场",
        "phonetic": "/stænd/",
        "emoji": "💃",
        "syllables": [
          "sta",
          "nd"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s2-u0-toe",
        "unitId": "ji-g3s2-u0",
        "en": "toe",
        "zh": "脚趾；足尖",
        "phonetic": "/toʊ/",
        "emoji": "💃",
        "syllables": [
          "t",
          "oe"
        ],
        "tricky": "oe"
      },
      {
        "id": "ji-g3s2-u0-touch",
        "unitId": "ji-g3s2-u0",
        "en": "touch",
        "zh": "接触；触觉",
        "phonetic": "/tʌtʃ/",
        "emoji": "💃",
        "syllables": [
          "tou",
          "ch"
        ],
        "tricky": "ou"
      },
      {
        "id": "ji-g3s2-u0-up",
        "unitId": "ji-g3s2-u0",
        "en": "up",
        "zh": "在…之上；向…的较高处",
        "phonetic": "/ʌp/",
        "emoji": "💃",
        "syllables": [
          "up"
        ],
        "tricky": "u"
      }
    ]
  },
  {
    "id": "ji-g3s2-u1",
    "edition": "joinin",
    "grade": "g3s2",
    "gradeLabel": "三年级下册",
    "unitLabel": "Unit 1",
    "title": "萌宠动物园",
    "icon": "🐘",
    "themeColor": "#54A0FF",
    "bossSkin": "boss_dj",
    "bossName": "DJ 墨水大魔王",
    "sticker": {
      "id": "st-ji-g3s2-u1",
      "name": "动物好朋友",
      "icon": "🐘",
      "desc": "攻克 Join In 三年级下册 Unit 1《萌宠动物园》解锁"
    },
    "words": [
      {
        "id": "ji-g3s2-u1-animal",
        "unitId": "ji-g3s2-u1",
        "en": "animal",
        "zh": "动物；动物的",
        "phonetic": "/ˈænɪm(ə)l/",
        "emoji": "🦁",
        "syllables": [
          "ani",
          "mal"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s2-u1-bear",
        "unitId": "ji-g3s2-u1",
        "en": "bear",
        "zh": "熊",
        "phonetic": "/ber/",
        "emoji": "🐻",
        "syllables": [
          "be",
          "ar"
        ],
        "tricky": "ear"
      },
      {
        "id": "ji-g3s2-u1-bird",
        "unitId": "ji-g3s2-u1",
        "en": "bird",
        "zh": "鸟",
        "phonetic": "/bɜːrd/",
        "emoji": "🐦",
        "syllables": [
          "bi",
          "rd"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s2-u1-budgie",
        "unitId": "ji-g3s2-u1",
        "en": "budgie",
        "zh": "虎皮鹦鹉；相思鹦鹉",
        "phonetic": "/ˈbʌdʒi/",
        "emoji": "🐦",
        "syllables": [
          "budg",
          "ie"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g3s2-u1-eat",
        "unitId": "ji-g3s2-u1",
        "en": "eat",
        "zh": "吃；喝",
        "phonetic": "/iːt/",
        "emoji": "🍽️",
        "syllables": [
          "e",
          "at"
        ],
        "tricky": "ea"
      },
      {
        "id": "ji-g3s2-u1-elephant",
        "unitId": "ji-g3s2-u1",
        "en": "elephant",
        "zh": "象；大号图画纸",
        "phonetic": "/ˈelɪfənt/",
        "emoji": "🐘",
        "syllables": [
          "el",
          "eph",
          "ant"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g3s2-u1-fish",
        "unitId": "ji-g3s2-u1",
        "en": "fish",
        "zh": "鱼；钓鱼",
        "phonetic": "/fɪʃ/",
        "emoji": "🐟",
        "syllables": [
          "fi",
          "sh"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s2-u1-fly",
        "unitId": "ji-g3s2-u1",
        "en": "fly",
        "zh": "飞；放飞",
        "phonetic": "/flaɪ/",
        "emoji": "✈️",
        "syllables": [
          "f",
          "ly"
        ],
        "tricky": "ly"
      },
      {
        "id": "ji-g3s2-u1-frog",
        "unitId": "ji-g3s2-u1",
        "en": "frog",
        "zh": "青蛙；辙叉",
        "phonetic": "/frɑːɡ/",
        "emoji": "🐘",
        "syllables": [
          "fr",
          "og"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g3s2-u1-giraffe",
        "unitId": "ji-g3s2-u1",
        "en": "giraffe",
        "zh": "长颈鹿",
        "phonetic": "/dʒəˈræf/",
        "emoji": "🐘",
        "syllables": [
          "gi",
          "ra",
          "ffe"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s2-u1-hamster",
        "unitId": "ji-g3s2-u1",
        "en": "hamster",
        "zh": "仓鼠；仓鼠毛皮",
        "phonetic": "/ˈhæmstər/",
        "emoji": "🐘",
        "syllables": [
          "ha",
          "ms",
          "ter"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s2-u1-have-got",
        "unitId": "ji-g3s2-u1",
        "en": "have got",
        "zh": "有；拥有",
        "phonetic": "",
        "emoji": "🐘",
        "syllables": [
          "ha",
          "ve",
          "got"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s2-u1-like",
        "unitId": "ji-g3s2-u1",
        "en": "like",
        "zh": "喜欢；想",
        "phonetic": "/laɪk/",
        "emoji": "🐘",
        "syllables": [
          "li",
          "ke"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s2-u1-mice",
        "unitId": "ji-g3s2-u1",
        "en": "mice",
        "zh": "老鼠(复数)",
        "phonetic": "/maɪs/",
        "emoji": "🐭",
        "syllables": [
          "mi",
          "ce"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s2-u1-monkey",
        "unitId": "ji-g3s2-u1",
        "en": "monkey",
        "zh": "猴子；顽童",
        "phonetic": "/ˈmʌŋki/",
        "emoji": "🐒",
        "syllables": [
          "monk",
          "ey"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g3s2-u1-panda",
        "unitId": "ji-g3s2-u1",
        "en": "panda",
        "zh": "熊猫；猫熊",
        "phonetic": "/ˈpændə/",
        "emoji": "🐼",
        "syllables": [
          "pan",
          "da"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s2-u1-pet",
        "unitId": "ji-g3s2-u1",
        "en": "pet",
        "zh": "宠物；生气",
        "phonetic": "/pet/",
        "emoji": "🐘",
        "syllables": [
          "p",
          "et"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g3s2-u1-sit",
        "unitId": "ji-g3s2-u1",
        "en": "sit",
        "zh": "坐；位于",
        "phonetic": "/sɪt/",
        "emoji": "🐘",
        "syllables": [
          "s",
          "it"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s2-u1-swim",
        "unitId": "ji-g3s2-u1",
        "en": "swim",
        "zh": "游泳；漂浮",
        "phonetic": "/swɪm/",
        "emoji": "⚽",
        "syllables": [
          "sw",
          "im"
        ],
        "tricky": "i"
      }
    ]
  },
  {
    "id": "ji-g3s2-u2",
    "edition": "joinin",
    "grade": "g3s2",
    "gradeLabel": "三年级下册",
    "unitLabel": "Unit 2",
    "title": "一周美食单",
    "icon": "🍗",
    "themeColor": "#10AC84",
    "bossSkin": "boss_octo",
    "bossName": "深海章鱼机甲王",
    "sticker": {
      "id": "st-ji-g3s2-u2",
      "name": "美食小主播",
      "icon": "🍗",
      "desc": "攻克 Join In 三年级下册 Unit 2《一周美食单》解锁"
    },
    "words": [
      {
        "id": "ji-g3s2-u2-chicken",
        "unitId": "ji-g3s2-u2",
        "en": "chicken",
        "zh": "鸡肉；小鸡",
        "phonetic": "/ˈtʃɪkɪn/",
        "emoji": "🐔",
        "syllables": [
          "ch",
          "ic",
          "ken"
        ],
        "tricky": "ch"
      },
      {
        "id": "ji-g3s2-u2-close",
        "unitId": "ji-g3s2-u2",
        "en": "close",
        "zh": "结束；紧密的",
        "phonetic": "/kloʊz/",
        "emoji": "🍗",
        "syllables": [
          "clo",
          "se"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g3s2-u2-dad",
        "unitId": "ji-g3s2-u2",
        "en": "dad",
        "zh": "爸爸",
        "phonetic": "/dæd/",
        "emoji": "👨‍👩‍👧",
        "syllables": [
          "d",
          "ad"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s2-u2-eye",
        "unitId": "ji-g3s2-u2",
        "en": "eye",
        "zh": "眼睛",
        "phonetic": "/aɪ/",
        "emoji": "😊",
        "syllables": [
          "e",
          "ye"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g3s2-u2-food",
        "unitId": "ji-g3s2-u2",
        "en": "food",
        "zh": "食物；养料",
        "phonetic": "/fuːd/",
        "emoji": "🍽️",
        "syllables": [
          "fo",
          "od"
        ],
        "tricky": "oo"
      },
      {
        "id": "ji-g3s2-u2-friday",
        "unitId": "ji-g3s2-u2",
        "en": "Friday",
        "zh": "星期五",
        "phonetic": "/ˈfraɪdeɪ/",
        "emoji": "📅",
        "syllables": [
          "Fri",
          "day"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s2-u2-hate",
        "unitId": "ji-g3s2-u2",
        "en": "hate",
        "zh": "讨厌",
        "phonetic": "/heɪt/",
        "emoji": "🍗",
        "syllables": [
          "ha",
          "te"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s2-u2-monday",
        "unitId": "ji-g3s2-u2",
        "en": "Monday",
        "zh": "星期一",
        "phonetic": "/ˈmʌndeɪ/",
        "emoji": "📅",
        "syllables": [
          "Mond",
          "ay"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g3s2-u2-mum",
        "unitId": "ji-g3s2-u2",
        "en": "mum",
        "zh": "妈妈",
        "phonetic": "/mʌm/",
        "emoji": "👨‍👩‍👧",
        "syllables": [
          "m",
          "um"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g3s2-u2-paint",
        "unitId": "ji-g3s2-u2",
        "en": "paint",
        "zh": "油漆；绘画",
        "phonetic": "/peɪnt/",
        "emoji": "✏️",
        "syllables": [
          "pai",
          "nt"
        ],
        "tricky": "ai"
      },
      {
        "id": "ji-g3s2-u2-saturday",
        "unitId": "ji-g3s2-u2",
        "en": "Saturday",
        "zh": "星期六",
        "phonetic": "/ˈsætərdeɪ/",
        "emoji": "📅",
        "syllables": [
          "Sa",
          "turd",
          "ay"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s2-u2-sunday",
        "unitId": "ji-g3s2-u2",
        "en": "Sunday",
        "zh": "星期日；礼拜日",
        "phonetic": "/ˈsʌndeɪ/",
        "emoji": "📅",
        "syllables": [
          "Sund",
          "ay"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g3s2-u2-thursday",
        "unitId": "ji-g3s2-u2",
        "en": "Thursday",
        "zh": "星期四",
        "phonetic": "/ˈθɜːrzdeɪ/",
        "emoji": "📅",
        "syllables": [
          "Th",
          "urs",
          "day"
        ],
        "tricky": "Th"
      },
      {
        "id": "ji-g3s2-u2-tuesday",
        "unitId": "ji-g3s2-u2",
        "en": "Tuesday",
        "zh": "星期二",
        "phonetic": "/ˈtuːzdeɪ/",
        "emoji": "📅",
        "syllables": [
          "Tu",
          "es",
          "day"
        ],
        "tricky": "ue"
      },
      {
        "id": "ji-g3s2-u2-wednesday",
        "unitId": "ji-g3s2-u2",
        "en": "Wednesday",
        "zh": "星期三",
        "phonetic": "/ˈwenzdeɪ/",
        "emoji": "📅",
        "syllables": [
          "Wedn",
          "esd",
          "ay"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g3s2-u2-week",
        "unitId": "ji-g3s2-u2",
        "en": "week",
        "zh": "周；星期",
        "phonetic": "/wiːk/",
        "emoji": "🍗",
        "syllables": [
          "we",
          "ek"
        ],
        "tricky": "ee"
      }
    ]
  },
  {
    "id": "ji-g3s2-u3",
    "edition": "joinin",
    "grade": "g3s2",
    "gradeLabel": "三年级下册",
    "unitLabel": "Unit 3",
    "title": "四季小衣橱",
    "icon": "👗",
    "themeColor": "#FF6B6B",
    "bossSkin": "boss_dino",
    "bossName": "积木暴龙霸王",
    "sticker": {
      "id": "st-ji-g3s2-u3",
      "name": "衣橱设计师",
      "icon": "👗",
      "desc": "攻克 Join In 三年级下册 Unit 3《四季小衣橱》解锁"
    },
    "words": [
      {
        "id": "ji-g3s2-u3-dress",
        "unitId": "ji-g3s2-u3",
        "en": "dress",
        "zh": "连衣裙；女装",
        "phonetic": "/dres/",
        "emoji": "👗",
        "syllables": [
          "dre",
          "ss"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g3s2-u3-jeans",
        "unitId": "ji-g3s2-u3",
        "en": "jeans",
        "zh": "牛仔裤；工装裤",
        "phonetic": "/dʒiːnz/",
        "emoji": "👟",
        "syllables": [
          "jea",
          "ns"
        ],
        "tricky": "ea"
      },
      {
        "id": "ji-g3s2-u3-put-on",
        "unitId": "ji-g3s2-u3",
        "en": "put on",
        "zh": "穿上；戴上",
        "phonetic": "/pʊt ɑːn/",
        "emoji": "👗",
        "syllables": [
          "put",
          "on"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g3s2-u3-shirt",
        "unitId": "ji-g3s2-u3",
        "en": "shirt",
        "zh": "衬衫；汗衫",
        "phonetic": "/ʃɜːrt/",
        "emoji": "👕",
        "syllables": [
          "shi",
          "rt"
        ],
        "tricky": "sh"
      },
      {
        "id": "ji-g3s2-u3-shoe",
        "unitId": "ji-g3s2-u3",
        "en": "shoe",
        "zh": "鞋；蹄铁",
        "phonetic": "/ʃuː/",
        "emoji": "👟",
        "syllables": [
          "sh",
          "oe"
        ],
        "tricky": "sh"
      },
      {
        "id": "ji-g3s2-u3-shorts",
        "unitId": "ji-g3s2-u3",
        "en": "shorts",
        "zh": "短裤",
        "phonetic": "/ʃɔːrts/",
        "emoji": "👟",
        "syllables": [
          "sho",
          "rts"
        ],
        "tricky": "sh"
      },
      {
        "id": "ji-g3s2-u3-skirt",
        "unitId": "ji-g3s2-u3",
        "en": "skirt",
        "zh": "短裙",
        "phonetic": "/skɜːrt/",
        "emoji": "👗",
        "syllables": [
          "ski",
          "rt"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s2-u3-sock",
        "unitId": "ji-g3s2-u3",
        "en": "sock",
        "zh": "重击；给……穿袜",
        "phonetic": "/sɑːk/",
        "emoji": "👟",
        "syllables": [
          "so",
          "ck"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g3s2-u3-sweater",
        "unitId": "ji-g3s2-u3",
        "en": "sweater",
        "zh": "毛线衣；运动衫",
        "phonetic": "/ˈswetər/",
        "emoji": "👕",
        "syllables": [
          "sw",
          "ea",
          "ter"
        ],
        "tricky": "ea"
      },
      {
        "id": "ji-g3s2-u3-toy",
        "unitId": "ji-g3s2-u3",
        "en": "toy",
        "zh": "玩具",
        "phonetic": "/tɔɪ/",
        "emoji": "👗",
        "syllables": [
          "t",
          "oy"
        ],
        "tricky": "oy"
      },
      {
        "id": "ji-g3s2-u3-trainer",
        "unitId": "ji-g3s2-u3",
        "en": "trainer",
        "zh": "助理教练；训练员",
        "phonetic": "/ˈtreɪnər/",
        "emoji": "👗",
        "syllables": [
          "tr",
          "ai",
          "ner"
        ],
        "tricky": "ai"
      },
      {
        "id": "ji-g3s2-u3-t-shirt",
        "unitId": "ji-g3s2-u3",
        "en": "T-shirt",
        "zh": "短袖圆领汗衫",
        "phonetic": "/ˈtiː ʃɜːrt/",
        "emoji": "👕",
        "syllables": [
          "T-shirt"
        ],
        "tricky": "sh"
      },
      {
        "id": "ji-g3s2-u3-wear",
        "unitId": "ji-g3s2-u3",
        "en": "wear",
        "zh": "衣物；磨损",
        "phonetic": "/wer/",
        "emoji": "👗",
        "syllables": [
          "we",
          "ar"
        ],
        "tricky": "ear"
      }
    ]
  },
  {
    "id": "ji-g3s2-u4",
    "edition": "joinin",
    "grade": "g3s2",
    "gradeLabel": "三年级下册",
    "unitLabel": "Unit 4",
    "title": "心情与数字",
    "icon": "🔢",
    "themeColor": "#A55EEA",
    "bossSkin": "boss_dj",
    "bossName": "DJ 墨水大魔王",
    "sticker": {
      "id": "st-ji-g3s2-u4",
      "name": "心情小太阳",
      "icon": "🔢",
      "desc": "攻克 Join In 三年级下册 Unit 4《心情与数字》解锁"
    },
    "words": [
      {
        "id": "ji-g3s2-u4-angry",
        "unitId": "ji-g3s2-u4",
        "en": "angry",
        "zh": "生气的；愤怒的",
        "phonetic": "/ˈæŋɡri/",
        "emoji": "😯",
        "syllables": [
          "ang",
          "ry"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s2-u4-another",
        "unitId": "ji-g3s2-u4",
        "en": "another",
        "zh": "另一个；另一个人",
        "phonetic": "/əˈnʌðər/",
        "emoji": "🔢",
        "syllables": [
          "an",
          "ot",
          "her"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s2-u4-big",
        "unitId": "ji-g3s2-u4",
        "en": "big",
        "zh": "大的；重要的",
        "phonetic": "/bɪɡ/",
        "emoji": "🔢",
        "syllables": [
          "b",
          "ig"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s2-u4-but",
        "unitId": "ji-g3s2-u4",
        "en": "but",
        "zh": "但是",
        "phonetic": "/bət/",
        "emoji": "🔢",
        "syllables": [
          "b",
          "ut"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g3s2-u4-cry",
        "unitId": "ji-g3s2-u4",
        "en": "cry",
        "zh": "叫喊；叫声",
        "phonetic": "/kraɪ/",
        "emoji": "😯",
        "syllables": [
          "c",
          "ry"
        ],
        "tricky": "ry"
      },
      {
        "id": "ji-g3s2-u4-cycle-helmet",
        "unitId": "ji-g3s2-u4",
        "en": "cycle helmet",
        "zh": "骑行头盔",
        "phonetic": "",
        "emoji": "🧢",
        "syllables": [
          "cyc",
          "le",
          "helm",
          "et"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g3s2-u4-eleven",
        "unitId": "ji-g3s2-u4",
        "en": "eleven",
        "zh": "十一；十一个",
        "phonetic": "/ɪˈlevn/",
        "emoji": "🔢",
        "syllables": [
          "ele",
          "ven"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g3s2-u4-eighteen",
        "unitId": "ji-g3s2-u4",
        "en": "eighteen",
        "zh": "十八；十八个",
        "phonetic": "/ˌeɪˈtiːn/",
        "emoji": "🔢",
        "syllables": [
          "ei",
          "ght",
          "een"
        ],
        "tricky": "ei"
      },
      {
        "id": "ji-g3s2-u4-feel",
        "unitId": "ji-g3s2-u4",
        "en": "feel",
        "zh": "感觉；触摸",
        "phonetic": "/fiːl/",
        "emoji": "🔢",
        "syllables": [
          "fe",
          "el"
        ],
        "tricky": "ee"
      },
      {
        "id": "ji-g3s2-u4-feeling",
        "unitId": "ji-g3s2-u4",
        "en": "feeling",
        "zh": "感觉；触觉",
        "phonetic": "/ˈfiːlɪŋ/",
        "emoji": "🔢",
        "syllables": [
          "fe",
          "el",
          "ing"
        ],
        "tricky": "ee"
      },
      {
        "id": "ji-g3s2-u4-fifteen",
        "unitId": "ji-g3s2-u4",
        "en": "fifteen",
        "zh": "十五；十五个",
        "phonetic": "/ˌfɪfˈtiːn/",
        "emoji": "🔢",
        "syllables": [
          "fi",
          "ft",
          "een"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s2-u4-finger",
        "unitId": "ji-g3s2-u4",
        "en": "finger",
        "zh": "手指；指针",
        "phonetic": "/ˈfɪŋɡər/",
        "emoji": "🔢",
        "syllables": [
          "fing",
          "er"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s2-u4-fourteen",
        "unitId": "ji-g3s2-u4",
        "en": "fourteen",
        "zh": "十四；十四个",
        "phonetic": "/ˌfɔːrˈtiːn/",
        "emoji": "🔢",
        "syllables": [
          "fo",
          "urt",
          "een"
        ],
        "tricky": "our"
      },
      {
        "id": "ji-g3s2-u4-he",
        "unitId": "ji-g3s2-u4",
        "en": "he",
        "zh": "他",
        "phonetic": "/hi/",
        "emoji": "🔢",
        "syllables": [
          "he"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g3s2-u4-need",
        "unitId": "ji-g3s2-u4",
        "en": "need",
        "zh": "需要；要求",
        "phonetic": "/niːd/",
        "emoji": "🔢",
        "syllables": [
          "ne",
          "ed"
        ],
        "tricky": "ee"
      },
      {
        "id": "ji-g3s2-u4-nineteen",
        "unitId": "ji-g3s2-u4",
        "en": "nineteen",
        "zh": "十九",
        "phonetic": "/ˌnaɪnˈtiːn/",
        "emoji": "🔢",
        "syllables": [
          "ni",
          "ne",
          "teen"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s2-u4-present",
        "unitId": "ji-g3s2-u4",
        "en": "present",
        "zh": "现在；礼物",
        "phonetic": "/ˈpreznt/",
        "emoji": "🔢",
        "syllables": [
          "pr",
          "es",
          "ent"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g3s2-u4-rice",
        "unitId": "ji-g3s2-u4",
        "en": "rice",
        "zh": "稻；米饭",
        "phonetic": "/raɪs/",
        "emoji": "🔢",
        "syllables": [
          "ri",
          "ce"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s2-u4-roar",
        "unitId": "ji-g3s2-u4",
        "en": "roar",
        "zh": "咆哮；吼",
        "phonetic": "/rɔːr/",
        "emoji": "🔢",
        "syllables": [
          "ro",
          "ar"
        ],
        "tricky": "oa"
      },
      {
        "id": "ji-g3s2-u4-sad",
        "unitId": "ji-g3s2-u4",
        "en": "sad",
        "zh": "难过的；悲哀的",
        "phonetic": "/sæd/",
        "emoji": "😯",
        "syllables": [
          "s",
          "ad"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s2-u4-scared",
        "unitId": "ji-g3s2-u4",
        "en": "scared",
        "zh": "使害怕；害怕的",
        "phonetic": "/skerd/",
        "emoji": "🔢",
        "syllables": [
          "sca",
          "red"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s2-u4-seventeen",
        "unitId": "ji-g3s2-u4",
        "en": "seventeen",
        "zh": "十七；十七个",
        "phonetic": "/ˌsevnˈtiːn/",
        "emoji": "🔢",
        "syllables": [
          "se",
          "vent",
          "een"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g3s2-u4-she",
        "unitId": "ji-g3s2-u4",
        "en": "she",
        "zh": "她",
        "phonetic": "/ʃi/",
        "emoji": "🔢",
        "syllables": [
          "s",
          "he"
        ],
        "tricky": "sh"
      },
      {
        "id": "ji-g3s2-u4-sit-down",
        "unitId": "ji-g3s2-u4",
        "en": "Sit down.",
        "zh": "坐下；住定",
        "phonetic": "",
        "emoji": "🔢",
        "syllables": [
          "Sit",
          "down."
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s2-u4-sixteen",
        "unitId": "ji-g3s2-u4",
        "en": "sixteen",
        "zh": "十六；十六的",
        "phonetic": "/ˌsɪksˈtiːn/",
        "emoji": "🔢",
        "syllables": [
          "si",
          "xt",
          "een"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s2-u4-sleep",
        "unitId": "ji-g3s2-u4",
        "en": "sleep",
        "zh": "睡眠；睡",
        "phonetic": "/sliːp/",
        "emoji": "🛋️",
        "syllables": [
          "sle",
          "ep"
        ],
        "tricky": "ee"
      },
      {
        "id": "ji-g3s2-u4-smile",
        "unitId": "ji-g3s2-u4",
        "en": "smile",
        "zh": "微笑；笑容",
        "phonetic": "/smaɪl/",
        "emoji": "😄",
        "syllables": [
          "smi",
          "le"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s2-u4-snap",
        "unitId": "ji-g3s2-u4",
        "en": "snap",
        "zh": "猛咬；劈啪声",
        "phonetic": "/snæp/",
        "emoji": "🔢",
        "syllables": [
          "sn",
          "ap"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s2-u4-sorry",
        "unitId": "ji-g3s2-u4",
        "en": "sorry",
        "zh": "遗憾的；对不起的",
        "phonetic": "/ˈsɑːri/",
        "emoji": "🔢",
        "syllables": [
          "sor",
          "ry"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g3s2-u4-stamp",
        "unitId": "ji-g3s2-u4",
        "en": "stamp",
        "zh": "邮票；印记",
        "phonetic": "/stæmp/",
        "emoji": "🔢",
        "syllables": [
          "sta",
          "mp"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s2-u4-stand-up",
        "unitId": "ji-g3s2-u4",
        "en": "Stand up.",
        "zh": "站起来；持久",
        "phonetic": "/ˈstænd ʌp/",
        "emoji": "🔢",
        "syllables": [
          "Sta",
          "nd",
          "up."
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s2-u4-stretch",
        "unitId": "ji-g3s2-u4",
        "en": "stretch",
        "zh": "伸展；张开",
        "phonetic": "/stretʃ/",
        "emoji": "🔢",
        "syllables": [
          "st",
          "re",
          "tch"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g3s2-u4-stupid",
        "unitId": "ji-g3s2-u4",
        "en": "stupid",
        "zh": "傻瓜；笨蛋",
        "phonetic": "/ˈstuːpɪd/",
        "emoji": "🔢",
        "syllables": [
          "stu",
          "pid"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g3s2-u4-thirteen",
        "unitId": "ji-g3s2-u4",
        "en": "thirteen",
        "zh": "十三；十三岁",
        "phonetic": "/ˌθɜːrˈtiːn/",
        "emoji": "🔢",
        "syllables": [
          "th",
          "irt",
          "een"
        ],
        "tricky": "th"
      },
      {
        "id": "ji-g3s2-u4-tired",
        "unitId": "ji-g3s2-u4",
        "en": "tired",
        "zh": "疲倦；对…腻烦",
        "phonetic": "/ˈtaɪərd/",
        "emoji": "🔢",
        "syllables": [
          "ti",
          "red"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s2-u4-twelve",
        "unitId": "ji-g3s2-u4",
        "en": "twelve",
        "zh": "十二；十二个",
        "phonetic": "/twelv/",
        "emoji": "🔢",
        "syllables": [
          "twe",
          "lve"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g3s2-u4-twenty",
        "unitId": "ji-g3s2-u4",
        "en": "twenty",
        "zh": "二十",
        "phonetic": "/ˈtwenti/",
        "emoji": "🔢",
        "syllables": [
          "twe",
          "nty"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g3s2-u4-we",
        "unitId": "ji-g3s2-u4",
        "en": "we",
        "zh": "我们",
        "phonetic": "/wi/",
        "emoji": "🔢",
        "syllables": [
          "we"
        ],
        "tricky": "e"
      }
    ]
  },
  {
    "id": "ji-g3s2-u5",
    "edition": "joinin",
    "grade": "g3s2",
    "gradeLabel": "三年级下册",
    "unitLabel": "Unit 5",
    "title": "早安好伙伴",
    "icon": "🥐",
    "themeColor": "#00D2D3",
    "bossSkin": "boss_octo",
    "bossName": "深海章鱼机甲王",
    "sticker": {
      "id": "st-ji-g3s2-u5",
      "name": "早餐元气王",
      "icon": "🥐",
      "desc": "攻克 Join In 三年级下册 Unit 5《早安好伙伴》解锁"
    },
    "words": [
      {
        "id": "ji-g3s2-u5-bad",
        "unitId": "ji-g3s2-u5",
        "en": "bad",
        "zh": "坏事；坏人",
        "phonetic": "/bæd/",
        "emoji": "🥐",
        "syllables": [
          "b",
          "ad"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s2-u5-bread",
        "unitId": "ji-g3s2-u5",
        "en": "bread",
        "zh": "面包；生计",
        "phonetic": "/bred/",
        "emoji": "🍔",
        "syllables": [
          "bre",
          "ad"
        ],
        "tricky": "ea"
      },
      {
        "id": "ji-g3s2-u5-breakfast",
        "unitId": "ji-g3s2-u5",
        "en": "breakfast",
        "zh": "早餐；早饭",
        "phonetic": "/ˈbrekfəst/",
        "emoji": "🍽️",
        "syllables": [
          "bre",
          "akf",
          "ast"
        ],
        "tricky": "ea"
      },
      {
        "id": "ji-g3s2-u5-bus",
        "unitId": "ji-g3s2-u5",
        "en": "bus",
        "zh": "公共汽车；乘公共汽车",
        "phonetic": "/bʌs/",
        "emoji": "🚌",
        "syllables": [
          "b",
          "us"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g3s2-u5-cola",
        "unitId": "ji-g3s2-u5",
        "en": "cola",
        "zh": "可乐",
        "phonetic": "/ˈkoʊlə/",
        "emoji": "🧃",
        "syllables": [
          "co",
          "la"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g3s2-u5-cornflakes",
        "unitId": "ji-g3s2-u5",
        "en": "cornflakes",
        "zh": "玉米片",
        "phonetic": "/ˈkɔːrnfleɪks/",
        "emoji": "🥐",
        "syllables": [
          "corn",
          "fla",
          "kes"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g3s2-u5-for",
        "unitId": "ji-g3s2-u5",
        "en": "for",
        "zh": "为了；给",
        "phonetic": "/fər/",
        "emoji": "🥐",
        "syllables": [
          "f",
          "or"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g3s2-u5-friend",
        "unitId": "ji-g3s2-u5",
        "en": "friend",
        "zh": "朋友；助手",
        "phonetic": "/frend/",
        "emoji": "🥐",
        "syllables": [
          "fri",
          "end"
        ],
        "tricky": "ie"
      },
      {
        "id": "ji-g3s2-u5-ham",
        "unitId": "ji-g3s2-u5",
        "en": "ham",
        "zh": "过火的；做作的",
        "phonetic": "/hæm/",
        "emoji": "🥐",
        "syllables": [
          "h",
          "am"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s2-u5-hamburger",
        "unitId": "ji-g3s2-u5",
        "en": "hamburger",
        "zh": "汉堡包；火腿汉堡",
        "phonetic": "/ˈhæmbɜːrɡər/",
        "emoji": "🍔",
        "syllables": [
          "hamb",
          "urg",
          "er"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s2-u5-hungry",
        "unitId": "ji-g3s2-u5",
        "en": "hungry",
        "zh": "饥饿的；渴望的",
        "phonetic": "/ˈhʌŋɡri/",
        "emoji": "🥐",
        "syllables": [
          "hung",
          "ry"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g3s2-u5-jam",
        "unitId": "ji-g3s2-u5",
        "en": "jam",
        "zh": "果酱；拥挤",
        "phonetic": "/dʒæm/",
        "emoji": "🥐",
        "syllables": [
          "j",
          "am"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s2-u5-noodles",
        "unitId": "ji-g3s2-u5",
        "en": "noodles",
        "zh": "面条；挂面",
        "phonetic": "/ˈnuːd(ə)lz/",
        "emoji": "🥐",
        "syllables": [
          "no",
          "od",
          "les"
        ],
        "tricky": "oo"
      },
      {
        "id": "ji-g3s2-u5-popcorn",
        "unitId": "ji-g3s2-u5",
        "en": "popcorn",
        "zh": "爆米花；爆玉米花",
        "phonetic": "/ˈpɑːpkɔːrn/",
        "emoji": "🥐",
        "syllables": [
          "po",
          "pc",
          "orn"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g3s2-u5-roll",
        "unitId": "ji-g3s2-u5",
        "en": "roll",
        "zh": "卷；卷形物",
        "phonetic": "/roʊl/",
        "emoji": "🥐",
        "syllables": [
          "ro",
          "ll"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g3s2-u5-toast",
        "unitId": "ji-g3s2-u5",
        "en": "toast",
        "zh": "干杯；烤面包",
        "phonetic": "/toʊst/",
        "emoji": "🥐",
        "syllables": [
          "toa",
          "st"
        ],
        "tricky": "oa"
      },
      {
        "id": "ji-g3s2-u5-tummy",
        "unitId": "ji-g3s2-u5",
        "en": "tummy",
        "zh": "肚子；胃",
        "phonetic": "/ˈtʌmi/",
        "emoji": "🥐",
        "syllables": [
          "tum",
          "my"
        ],
        "tricky": "u"
      }
    ]
  },
  {
    "id": "ji-g3s2-u6",
    "edition": "joinin",
    "grade": "g3s2",
    "gradeLabel": "三年级下册",
    "unitLabel": "Unit 6",
    "title": "身体动一动",
    "icon": "👂",
    "themeColor": "#FF9FF3",
    "bossSkin": "boss_dino",
    "bossName": "积木暴龙霸王",
    "sticker": {
      "id": "st-ji-g3s2-u6",
      "name": "运动小健将",
      "icon": "👂",
      "desc": "攻克 Join In 三年级下册 Unit 6《身体动一动》解锁"
    },
    "words": [
      {
        "id": "ji-g3s2-u6-body",
        "unitId": "ji-g3s2-u6",
        "en": "body",
        "zh": "身体",
        "phonetic": "/ˈbɑːdi/",
        "emoji": "😊",
        "syllables": [
          "bo",
          "dy"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g3s2-u6-captain",
        "unitId": "ji-g3s2-u6",
        "en": "captain",
        "zh": "队长；首领",
        "phonetic": "/ˈkæptɪn/",
        "emoji": "👂",
        "syllables": [
          "ca",
          "pt",
          "ain"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s2-u6-congratulations",
        "unitId": "ji-g3s2-u6",
        "en": "congratulations",
        "zh": "祝贺",
        "phonetic": "/kənˌɡrætʃəˈleɪʃənz/",
        "emoji": "👂",
        "syllables": [
          "cong",
          "ra",
          "tulations"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g3s2-u6-ear",
        "unitId": "ji-g3s2-u6",
        "en": "ear",
        "zh": "耳朵",
        "phonetic": "/ɪr/",
        "emoji": "😊",
        "syllables": [
          "e",
          "ar"
        ],
        "tricky": "ear"
      },
      {
        "id": "ji-g3s2-u6-everybody",
        "unitId": "ji-g3s2-u6",
        "en": "everybody",
        "zh": "每个人",
        "phonetic": "/ˈevribɑːdi/",
        "emoji": "👂",
        "syllables": [
          "eve",
          "ry",
          "body"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g3s2-u6-face",
        "unitId": "ji-g3s2-u6",
        "en": "face",
        "zh": "脸",
        "phonetic": "/feɪs/",
        "emoji": "😊",
        "syllables": [
          "fa",
          "ce"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s2-u6-foot",
        "unitId": "ji-g3s2-u6",
        "en": "foot",
        "zh": "脚",
        "phonetic": "/fʊt/",
        "emoji": "🏃",
        "syllables": [
          "fo",
          "ot"
        ],
        "tricky": "oo"
      },
      {
        "id": "ji-g3s2-u6-hair",
        "unitId": "ji-g3s2-u6",
        "en": "hair",
        "zh": "头发",
        "phonetic": "/her/",
        "emoji": "😊",
        "syllables": [
          "ha",
          "ir"
        ],
        "tricky": "air"
      },
      {
        "id": "ji-g3s2-u6-how",
        "unitId": "ji-g3s2-u6",
        "en": "how",
        "zh": "如何；多少",
        "phonetic": "/haʊ/",
        "emoji": "👂",
        "syllables": [
          "h",
          "ow"
        ],
        "tricky": "ow"
      },
      {
        "id": "ji-g3s2-u6-long",
        "unitId": "ji-g3s2-u6",
        "en": "long",
        "zh": "长时间；长音节",
        "phonetic": "/lɔːŋ/",
        "emoji": "👂",
        "syllables": [
          "lo",
          "ng"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g3s2-u6-mouth",
        "unitId": "ji-g3s2-u6",
        "en": "mouth",
        "zh": "嘴",
        "phonetic": "/maʊθ/",
        "emoji": "😊",
        "syllables": [
          "mou",
          "th"
        ],
        "tricky": "ou"
      },
      {
        "id": "ji-g3s2-u6-mr",
        "unitId": "ji-g3s2-u6",
        "en": "Mr",
        "zh": "先生",
        "phonetic": "/ˈmɪstər/",
        "emoji": "👂",
        "syllables": [
          "Mr"
        ],
        "tricky": "M"
      },
      {
        "id": "ji-g3s2-u6-mrs",
        "unitId": "ji-g3s2-u6",
        "en": "Mrs",
        "zh": "太太；夫人",
        "phonetic": "/ˈmɪsɪz/",
        "emoji": "👂",
        "syllables": [
          "M",
          "rs"
        ],
        "tricky": "rs"
      },
      {
        "id": "ji-g3s2-u6-nice",
        "unitId": "ji-g3s2-u6",
        "en": "nice",
        "zh": "精密的；美好的",
        "phonetic": "/naɪs/",
        "emoji": "👂",
        "syllables": [
          "ni",
          "ce"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s2-u6-rock",
        "unitId": "ji-g3s2-u6",
        "en": "rock",
        "zh": "岩石；摇滚乐",
        "phonetic": "/rɑːk/",
        "emoji": "👂",
        "syllables": [
          "ro",
          "ck"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g3s2-u6-pirate",
        "unitId": "ji-g3s2-u6",
        "en": "pirate",
        "zh": "海盗；盗版",
        "phonetic": "/ˈpaɪrət/",
        "emoji": "👂",
        "syllables": [
          "pi",
          "ra",
          "te"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s2-u6-short",
        "unitId": "ji-g3s2-u6",
        "en": "short",
        "zh": "短；缺乏",
        "phonetic": "/ʃɔːrt/",
        "emoji": "👂",
        "syllables": [
          "sho",
          "rt"
        ],
        "tricky": "sh"
      },
      {
        "id": "ji-g3s2-u6-show",
        "unitId": "ji-g3s2-u6",
        "en": "show",
        "zh": "显示；表演",
        "phonetic": "/ʃoʊ/",
        "emoji": "👂",
        "syllables": [
          "sh",
          "ow"
        ],
        "tricky": "sh"
      },
      {
        "id": "ji-g3s2-u6-small",
        "unitId": "ji-g3s2-u6",
        "en": "small",
        "zh": "小件物品；矮小的人",
        "phonetic": "/smɔːl/",
        "emoji": "👂",
        "syllables": [
          "sma",
          "ll"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s2-u6-they",
        "unitId": "ji-g3s2-u6",
        "en": "they",
        "zh": "他们",
        "phonetic": "/ðeɪ/",
        "emoji": "👂",
        "syllables": [
          "th",
          "ey"
        ],
        "tricky": "th"
      },
      {
        "id": "ji-g3s2-u6-tooth",
        "unitId": "ji-g3s2-u6",
        "en": "tooth",
        "zh": "牙齿；给……装齿",
        "phonetic": "/tuːθ/",
        "emoji": "👂",
        "syllables": [
          "too",
          "th"
        ],
        "tricky": "oo"
      },
      {
        "id": "ji-g3s2-u6-turkey",
        "unitId": "ji-g3s2-u6",
        "en": "Turkey",
        "zh": "土耳其",
        "phonetic": "/ˈtɜːrki/",
        "emoji": "👂",
        "syllables": [
          "Turk",
          "ey"
        ],
        "tricky": "u"
      }
    ]
  },
  {
    "id": "ji-g3s2-u7",
    "edition": "joinin",
    "grade": "g3s2",
    "gradeLabel": "三年级下册",
    "unitLabel": "拓展篇",
    "title": "音乐小剧场",
    "icon": "🤡",
    "themeColor": "#F368E0",
    "bossSkin": "boss_dj",
    "bossName": "DJ 墨水大魔王",
    "sticker": {
      "id": "st-ji-g3s2-u7",
      "name": "剧场小演员",
      "icon": "🤡",
      "desc": "攻克 Join In 三年级下册 拓展篇《音乐小剧场》解锁"
    },
    "words": [
      {
        "id": "ji-g3s2-u7-alarm-clock",
        "unitId": "ji-g3s2-u7",
        "en": "alarm clock",
        "zh": "闹钟",
        "phonetic": "",
        "emoji": "⏰",
        "syllables": [
          "ala",
          "rm",
          "clo",
          "ck"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s2-u7-can",
        "unitId": "ji-g3s2-u7",
        "en": "can",
        "zh": "能；能够",
        "phonetic": "/kən/",
        "emoji": "🤡",
        "syllables": [
          "c",
          "an"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s2-u7-car",
        "unitId": "ji-g3s2-u7",
        "en": "car",
        "zh": "汽车；车厢",
        "phonetic": "/kɑːr/",
        "emoji": "🚗",
        "syllables": [
          "c",
          "ar"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s2-u7-cheese",
        "unitId": "ji-g3s2-u7",
        "en": "cheese",
        "zh": "奶酪；干酪",
        "phonetic": "/tʃiːz/",
        "emoji": "🤡",
        "syllables": [
          "chee",
          "se"
        ],
        "tricky": "ch"
      },
      {
        "id": "ji-g3s2-u7-chips",
        "unitId": "ji-g3s2-u7",
        "en": "chips",
        "zh": "薯条",
        "phonetic": "/tʃɪps/",
        "emoji": "🍽️",
        "syllables": [
          "chi",
          "ps"
        ],
        "tricky": "ch"
      },
      {
        "id": "ji-g3s2-u7-clean",
        "unitId": "ji-g3s2-u7",
        "en": "clean",
        "zh": "打扫；干净的",
        "phonetic": "/kliːn/",
        "emoji": "🤡",
        "syllables": [
          "cle",
          "an"
        ],
        "tricky": "ea"
      },
      {
        "id": "ji-g3s2-u7-clown",
        "unitId": "ji-g3s2-u7",
        "en": "clown",
        "zh": "小丑；乡下人",
        "phonetic": "/klaʊn/",
        "emoji": "🤡",
        "syllables": [
          "clo",
          "wn"
        ],
        "tricky": "ow"
      },
      {
        "id": "ji-g3s2-u7-for",
        "unitId": "ji-g3s2-u7",
        "en": "for",
        "zh": "为了；给",
        "phonetic": "/fər/",
        "emoji": "🤡",
        "syllables": [
          "f",
          "or"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g3s2-u7-forget",
        "unitId": "ji-g3s2-u7",
        "en": "forget",
        "zh": "忘记；忽略",
        "phonetic": "/fərˈɡet/",
        "emoji": "🤡",
        "syllables": [
          "forg",
          "et"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g3s2-u7-get",
        "unitId": "ji-g3s2-u7",
        "en": "get",
        "zh": "生殖；幼兽",
        "phonetic": "/ɡet/",
        "emoji": "🤡",
        "syllables": [
          "g",
          "et"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g3s2-u7-grass",
        "unitId": "ji-g3s2-u7",
        "en": "grass",
        "zh": "草；草地",
        "phonetic": "/ɡræs/",
        "emoji": "🌸",
        "syllables": [
          "gra",
          "ss"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s2-u7-hot",
        "unitId": "ji-g3s2-u7",
        "en": "hot",
        "zh": "热的；辣的",
        "phonetic": "/hɑːt/",
        "emoji": "☀️",
        "syllables": [
          "h",
          "ot"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g3s2-u7-hot-dog",
        "unitId": "ji-g3s2-u7",
        "en": "hot dog",
        "zh": "热狗；灵巧动作表演者",
        "phonetic": "",
        "emoji": "🐶",
        "syllables": [
          "hot",
          "dog"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g3s2-u7-july",
        "unitId": "ji-g3s2-u7",
        "en": "July",
        "zh": "七月",
        "phonetic": "/dʒʊˈlaɪ/",
        "emoji": "📅",
        "syllables": [
          "Ju",
          "ly"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g3s2-u7-letter",
        "unitId": "ji-g3s2-u7",
        "en": "letter",
        "zh": "信；字母",
        "phonetic": "/ˈletər/",
        "emoji": "🤡",
        "syllables": [
          "lett",
          "er"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g3s2-u7-pack",
        "unitId": "ji-g3s2-u7",
        "en": "pack",
        "zh": "包装；一群",
        "phonetic": "/pæk/",
        "emoji": "🎒",
        "syllables": [
          "pa",
          "ck"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s2-u7-park",
        "unitId": "ji-g3s2-u7",
        "en": "park",
        "zh": "公园；停放",
        "phonetic": "/pɑːrk/",
        "emoji": "🤡",
        "syllables": [
          "pa",
          "rk"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s2-u7-picnic",
        "unitId": "ji-g3s2-u7",
        "en": "picnic",
        "zh": "野餐",
        "phonetic": "/ˈpɪknɪk/",
        "emoji": "🤡",
        "syllables": [
          "picn",
          "ic"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g3s2-u7-postman",
        "unitId": "ji-g3s2-u7",
        "en": "postman",
        "zh": "邮递员；邮差",
        "phonetic": "/ˈpoʊstmən/",
        "emoji": "🤡",
        "syllables": [
          "po",
          "st",
          "man"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g3s2-u7-ranger",
        "unitId": "ji-g3s2-u7",
        "en": "ranger",
        "zh": "突击队员；漫游者",
        "phonetic": "/ˈreɪndʒər/",
        "emoji": "🤡",
        "syllables": [
          "rang",
          "er"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s2-u7-room",
        "unitId": "ji-g3s2-u7",
        "en": "room",
        "zh": "房间；空间",
        "phonetic": "/ruːm/",
        "emoji": "🤡",
        "syllables": [
          "ro",
          "om"
        ],
        "tricky": "oo"
      },
      {
        "id": "ji-g3s2-u7-sandwich",
        "unitId": "ji-g3s2-u7",
        "en": "sandwich",
        "zh": "三明治",
        "phonetic": "/ˈsænwɪtʃ/",
        "emoji": "🍔",
        "syllables": [
          "sa",
          "ndw",
          "ich"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s2-u7-shout",
        "unitId": "ji-g3s2-u7",
        "en": "shout",
        "zh": "呼喊；呼叫",
        "phonetic": "/ʃaʊt/",
        "emoji": "🤡",
        "syllables": [
          "sho",
          "ut"
        ],
        "tricky": "sh"
      },
      {
        "id": "ji-g3s2-u7-sky",
        "unitId": "ji-g3s2-u7",
        "en": "sky",
        "zh": "天空；顶点",
        "phonetic": "/skaɪ/",
        "emoji": "☁️",
        "syllables": [
          "s",
          "ky"
        ],
        "tricky": "ky"
      },
      {
        "id": "ji-g3s2-u7-some",
        "unitId": "ji-g3s2-u7",
        "en": "some",
        "zh": "一些；某个",
        "phonetic": "/sʌm/",
        "emoji": "🤡",
        "syllables": [
          "so",
          "me"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g3s2-u7-spaghetti",
        "unitId": "ji-g3s2-u7",
        "en": "spaghetti",
        "zh": "意大利式细面条",
        "phonetic": "/spəˈɡeti/",
        "emoji": "🤡",
        "syllables": [
          "spa",
          "ghe",
          "tti"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g3s2-u7-thing",
        "unitId": "ji-g3s2-u7",
        "en": "thing",
        "zh": "事情；东西",
        "phonetic": "/θɪŋ/",
        "emoji": "🤡",
        "syllables": [
          "thi",
          "ng"
        ],
        "tricky": "th"
      },
      {
        "id": "ji-g3s2-u7-turn-off",
        "unitId": "ji-g3s2-u7",
        "en": "turn off",
        "zh": "关掉",
        "phonetic": "/tɜːrn ɔ:f/",
        "emoji": "🤡",
        "syllables": [
          "tu",
          "rn",
          "off"
        ],
        "tricky": "u"
      }
    ]
  },
  {
    "id": "ji-g4s1-u0",
    "edition": "joinin",
    "grade": "g4s1",
    "gradeLabel": "四年级上册",
    "unitLabel": "Starter",
    "title": "骑车去上学",
    "icon": "🚲",
    "themeColor": "#FF9F43",
    "bossSkin": "boss_octo",
    "bossName": "深海章鱼机甲王",
    "sticker": {
      "id": "st-ji-g4s1-u0",
      "name": "快乐小骑手",
      "icon": "🚲",
      "desc": "攻克 Join In 四年级上册 Starter《骑车去上学》解锁"
    },
    "words": [
      {
        "id": "ji-g4s1-u0-a",
        "unitId": "ji-g4s1-u0",
        "en": "a",
        "zh": "一个",
        "phonetic": "/ə/",
        "emoji": "🚲",
        "syllables": [
          "a"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u0-an",
        "unitId": "ji-g4s1-u0",
        "en": "an",
        "zh": "一个",
        "phonetic": "/ən/",
        "emoji": "🚲",
        "syllables": [
          "an"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u0-away",
        "unitId": "ji-g4s1-u0",
        "en": "away",
        "zh": "离去；离开",
        "phonetic": "/əˈweɪ/",
        "emoji": "🚲",
        "syllables": [
          "aw",
          "ay"
        ],
        "tricky": "aw"
      },
      {
        "id": "ji-g4s1-u0-bag",
        "unitId": "ji-g4s1-u0",
        "en": "bag",
        "zh": "书包；袋子",
        "phonetic": "/bæɡ/",
        "emoji": "🎒",
        "syllables": [
          "b",
          "ag"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u0-bake",
        "unitId": "ji-g4s1-u0",
        "en": "bake",
        "zh": "烤；烘烤食品",
        "phonetic": "/beɪk/",
        "emoji": "🚲",
        "syllables": [
          "ba",
          "ke"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u0-bike",
        "unitId": "ji-g4s1-u0",
        "en": "bike",
        "zh": "自行车；脚踏车",
        "phonetic": "/baɪk/",
        "emoji": "🚲",
        "syllables": [
          "bi",
          "ke"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s1-u0-blow-a-kiss",
        "unitId": "ji-g4s1-u0",
        "en": "blow a kiss",
        "zh": "飞吻",
        "phonetic": "",
        "emoji": "🚲",
        "syllables": [
          "bl",
          "ow",
          "a",
          "ki",
          "ss"
        ],
        "tricky": "ow"
      },
      {
        "id": "ji-g4s1-u0-boy",
        "unitId": "ji-g4s1-u0",
        "en": "boy",
        "zh": "男孩；男人",
        "phonetic": "/bɔɪ/",
        "emoji": "🚲",
        "syllables": [
          "b",
          "oy"
        ],
        "tricky": "oy"
      },
      {
        "id": "ji-g4s1-u0-break",
        "unitId": "ji-g4s1-u0",
        "en": "break",
        "zh": "打破；折断",
        "phonetic": "/breɪk/",
        "emoji": "🚲",
        "syllables": [
          "bre",
          "ak"
        ],
        "tricky": "ea"
      },
      {
        "id": "ji-g4s1-u0-catch",
        "unitId": "ji-g4s1-u0",
        "en": "catch",
        "zh": "捕捉；捕获物",
        "phonetic": "/kætʃ/",
        "emoji": "🚲",
        "syllables": [
          "cat",
          "ch"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u0-clock",
        "unitId": "ji-g4s1-u0",
        "en": "clock",
        "zh": "时钟；计时器",
        "phonetic": "/klɑːk/",
        "emoji": "⏰",
        "syllables": [
          "clo",
          "ck"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s1-u0-cow",
        "unitId": "ji-g4s1-u0",
        "en": "cow",
        "zh": "奶牛；母牛",
        "phonetic": "/kaʊ/",
        "emoji": "🐮",
        "syllables": [
          "c",
          "ow"
        ],
        "tricky": "ow"
      },
      {
        "id": "ji-g4s1-u0-crazy",
        "unitId": "ji-g4s1-u0",
        "en": "crazy",
        "zh": "疯狂的；狂热的",
        "phonetic": "/ˈkreɪzi/",
        "emoji": "🚲",
        "syllables": [
          "cra",
          "zy"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u0-do",
        "unitId": "ji-g4s1-u0",
        "en": "do",
        "zh": "行；足够",
        "phonetic": "/duː/",
        "emoji": "🚲",
        "syllables": [
          "do"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s1-u0-don-t",
        "unitId": "ji-g4s1-u0",
        "en": "don't",
        "zh": "禁忌；表示否定",
        "phonetic": "",
        "emoji": "🚲",
        "syllables": [
          "don't"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s1-u0-do-not",
        "unitId": "ji-g4s1-u0",
        "en": "do not",
        "zh": "不；不要",
        "phonetic": "",
        "emoji": "🚲",
        "syllables": [
          "do",
          "not"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s1-u0-football",
        "unitId": "ji-g4s1-u0",
        "en": "football",
        "zh": "足球；橄榄球",
        "phonetic": "/ˈfʊtbɔːl/",
        "emoji": "⚽",
        "syllables": [
          "fo",
          "otb",
          "all"
        ],
        "tricky": "oo"
      },
      {
        "id": "ji-g4s1-u0-go-to-school",
        "unitId": "ji-g4s1-u0",
        "en": "go to school",
        "zh": "到校上课；上学去",
        "phonetic": "",
        "emoji": "🏫",
        "syllables": [
          "go",
          "to",
          "sch",
          "ool"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s1-u0-have",
        "unitId": "ji-g4s1-u0",
        "en": "have",
        "zh": "已经；有",
        "phonetic": "/həv/",
        "emoji": "🚲",
        "syllables": [
          "ha",
          "ve"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u0-kiss",
        "unitId": "ji-g4s1-u0",
        "en": "kiss",
        "zh": "吻；轻拂",
        "phonetic": "/kɪs/",
        "emoji": "🚲",
        "syllables": [
          "ki",
          "ss"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s1-u0-policeman",
        "unitId": "ji-g4s1-u0",
        "en": "policeman",
        "zh": "警察；警员",
        "phonetic": "/pəˈliːsmən/",
        "emoji": "🚲",
        "syllables": [
          "po",
          "li",
          "ceman"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s1-u0-ride",
        "unitId": "ji-g4s1-u0",
        "en": "ride",
        "zh": "骑；乘坐",
        "phonetic": "/raɪd/",
        "emoji": "🚲",
        "syllables": [
          "ri",
          "de"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s1-u0-school",
        "unitId": "ji-g4s1-u0",
        "en": "school",
        "zh": "学校",
        "phonetic": "/skuːl/",
        "emoji": "🏫",
        "syllables": [
          "sch",
          "ool"
        ],
        "tricky": "ch"
      },
      {
        "id": "ji-g4s1-u0-street",
        "unitId": "ji-g4s1-u0",
        "en": "street",
        "zh": "街道",
        "phonetic": "/striːt/",
        "emoji": "🚲",
        "syllables": [
          "str",
          "eet"
        ],
        "tricky": "ee"
      },
      {
        "id": "ji-g4s1-u0-take-out",
        "unitId": "ji-g4s1-u0",
        "en": "take out",
        "zh": "取出；带出",
        "phonetic": "",
        "emoji": "🚲",
        "syllables": [
          "ta",
          "ke",
          "out"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u0-through",
        "unitId": "ji-g4s1-u0",
        "en": "through",
        "zh": "通过；穿过",
        "phonetic": "/θruː/",
        "emoji": "🚲",
        "syllables": [
          "th",
          "ro",
          "ugh"
        ],
        "tricky": "th"
      }
    ]
  },
  {
    "id": "ji-g4s1-u1",
    "edition": "joinin",
    "grade": "g4s1",
    "gradeLabel": "四年级上册",
    "unitLabel": "Unit 1",
    "title": "月份与季节",
    "icon": "🍁",
    "themeColor": "#54A0FF",
    "bossSkin": "boss_dino",
    "bossName": "积木暴龙霸王",
    "sticker": {
      "id": "st-ji-g4s1-u1",
      "name": "四季小精灵",
      "icon": "🍁",
      "desc": "攻克 Join In 四年级上册 Unit 1《月份与季节》解锁"
    },
    "words": [
      {
        "id": "ji-g4s1-u1-april",
        "unitId": "ji-g4s1-u1",
        "en": "April",
        "zh": "四月",
        "phonetic": "/ˈeɪprəl/",
        "emoji": "📅",
        "syllables": [
          "Apr",
          "il"
        ],
        "tricky": "A"
      },
      {
        "id": "ji-g4s1-u1-august",
        "unitId": "ji-g4s1-u1",
        "en": "August",
        "zh": "八月",
        "phonetic": "/ˈɔːɡəst/",
        "emoji": "📅",
        "syllables": [
          "Au",
          "gust"
        ],
        "tricky": "Au"
      },
      {
        "id": "ji-g4s1-u1-autumn",
        "unitId": "ji-g4s1-u1",
        "en": "autumn",
        "zh": "秋天",
        "phonetic": "/ˈɔːtəm/",
        "emoji": "🍁",
        "syllables": [
          "au",
          "tumn"
        ],
        "tricky": "au"
      },
      {
        "id": "ji-g4s1-u1-canada",
        "unitId": "ji-g4s1-u1",
        "en": "Canada",
        "zh": "加拿大",
        "phonetic": "/ˈkænədə/",
        "emoji": "🌍",
        "syllables": [
          "Ca",
          "na",
          "da"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u1-cold",
        "unitId": "ji-g4s1-u1",
        "en": "cold",
        "zh": "寒冷的；感冒",
        "phonetic": "/kəʊld/",
        "emoji": "❄️",
        "syllables": [
          "co",
          "ld"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s1-u1-cool",
        "unitId": "ji-g4s1-u1",
        "en": "cool",
        "zh": "凉爽的；酷的",
        "phonetic": "/kuːl/",
        "emoji": "🍁",
        "syllables": [
          "co",
          "ol"
        ],
        "tricky": "oo"
      },
      {
        "id": "ji-g4s1-u1-december",
        "unitId": "ji-g4s1-u1",
        "en": "December",
        "zh": "十二月",
        "phonetic": "/dɪˈsembər/",
        "emoji": "📅",
        "syllables": [
          "De",
          "cemb",
          "er"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g4s1-u1-february",
        "unitId": "ji-g4s1-u1",
        "en": "February",
        "zh": "二月",
        "phonetic": "/ˈfebrueri/",
        "emoji": "📅",
        "syllables": [
          "Febr",
          "ua",
          "ry"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g4s1-u1-how-old",
        "unitId": "ji-g4s1-u1",
        "en": "how old",
        "zh": "多少岁",
        "phonetic": "",
        "emoji": "🍁",
        "syllables": [
          "how",
          "old"
        ],
        "tricky": "ow"
      },
      {
        "id": "ji-g4s1-u1-in",
        "unitId": "ji-g4s1-u1",
        "en": "in",
        "zh": "在……里",
        "phonetic": "/ɪn/",
        "emoji": "🍁",
        "syllables": [
          "in"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s1-u1-january",
        "unitId": "ji-g4s1-u1",
        "en": "January",
        "zh": "一月",
        "phonetic": "/ˈdʒænjueri/",
        "emoji": "📅",
        "syllables": [
          "Ja",
          "nua",
          "ry"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u1-june",
        "unitId": "ji-g4s1-u1",
        "en": "June",
        "zh": "六月；琼",
        "phonetic": "/dʒuːn/",
        "emoji": "📅",
        "syllables": [
          "Ju",
          "ne"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g4s1-u1-march",
        "unitId": "ji-g4s1-u1",
        "en": "March",
        "zh": "三月",
        "phonetic": "/mɑːrtʃ/",
        "emoji": "📅",
        "syllables": [
          "Mar",
          "ch"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u1-may",
        "unitId": "ji-g4s1-u1",
        "en": "May",
        "zh": "可以；能够",
        "phonetic": "/meɪ/",
        "emoji": "📅",
        "syllables": [
          "M",
          "ay"
        ],
        "tricky": "ay"
      },
      {
        "id": "ji-g4s1-u1-nice-to-meet-you",
        "unitId": "ji-g4s1-u1",
        "en": "Nice to meet you.",
        "zh": "很高兴见到你；很高兴认识你",
        "phonetic": "",
        "emoji": "🍁",
        "syllables": [
          "Ni",
          "ce",
          "to",
          "me",
          "et",
          "y",
          "ou."
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s1-u1-november",
        "unitId": "ji-g4s1-u1",
        "en": "November",
        "zh": "十一月",
        "phonetic": "/noʊˈvembər/",
        "emoji": "📅",
        "syllables": [
          "No",
          "vemb",
          "er"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s1-u1-october",
        "unitId": "ji-g4s1-u1",
        "en": "October",
        "zh": "十月",
        "phonetic": "/ɑːkˈtoʊbər/",
        "emoji": "📅",
        "syllables": [
          "Oct",
          "o",
          "ber"
        ],
        "tricky": "O"
      },
      {
        "id": "ji-g4s1-u1-remember",
        "unitId": "ji-g4s1-u1",
        "en": "remember",
        "zh": "记得；记起",
        "phonetic": "/rɪˈmembər/",
        "emoji": "🍁",
        "syllables": [
          "re",
          "memb",
          "er"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g4s1-u1-season",
        "unitId": "ji-g4s1-u1",
        "en": "season",
        "zh": "时期；季节",
        "phonetic": "/ˈsiːzn/",
        "emoji": "🍁",
        "syllables": [
          "sea",
          "son"
        ],
        "tricky": "ea"
      },
      {
        "id": "ji-g4s1-u1-september",
        "unitId": "ji-g4s1-u1",
        "en": "September",
        "zh": "九月",
        "phonetic": "/sepˈtembər/",
        "emoji": "📅",
        "syllables": [
          "Sept",
          "emb",
          "er"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g4s1-u1-spring",
        "unitId": "ji-g4s1-u1",
        "en": "spring",
        "zh": "春天",
        "phonetic": "/sprɪŋ/",
        "emoji": "🌸",
        "syllables": [
          "spr",
          "ing"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s1-u1-summer",
        "unitId": "ji-g4s1-u1",
        "en": "summer",
        "zh": "夏季；全盛时期",
        "phonetic": "/ˈsʌmər/",
        "emoji": "☀️",
        "syllables": [
          "summ",
          "er"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g4s1-u1-warm",
        "unitId": "ji-g4s1-u1",
        "en": "warm",
        "zh": "温暖的",
        "phonetic": "/wɔːrm/",
        "emoji": "☀️",
        "syllables": [
          "wa",
          "rm"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u1-when",
        "unitId": "ji-g4s1-u1",
        "en": "when",
        "zh": "考虑到；既然",
        "phonetic": "/wen/",
        "emoji": "🍁",
        "syllables": [
          "wh",
          "en"
        ],
        "tricky": "wh"
      },
      {
        "id": "ji-g4s1-u1-where",
        "unitId": "ji-g4s1-u1",
        "en": "where",
        "zh": "在…的地方；地点",
        "phonetic": "/wer/",
        "emoji": "🍁",
        "syllables": [
          "whe",
          "re"
        ],
        "tricky": "wh"
      },
      {
        "id": "ji-g4s1-u1-which",
        "unitId": "ji-g4s1-u1",
        "en": "which",
        "zh": "哪一个；哪一些",
        "phonetic": "/wɪtʃ/",
        "emoji": "🍁",
        "syllables": [
          "whi",
          "ch"
        ],
        "tricky": "wh"
      },
      {
        "id": "ji-g4s1-u1-why",
        "unitId": "ji-g4s1-u1",
        "en": "why",
        "zh": "哎呀！什么？；为什么",
        "phonetic": "/waɪ/",
        "emoji": "🍁",
        "syllables": [
          "w",
          "hy"
        ],
        "tricky": "wh"
      },
      {
        "id": "ji-g4s1-u1-wind",
        "unitId": "ji-g4s1-u1",
        "en": "wind",
        "zh": "缠绕；上发条",
        "phonetic": "/wɪnd/",
        "emoji": "🍁",
        "syllables": [
          "wi",
          "nd"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s1-u1-winter",
        "unitId": "ji-g4s1-u1",
        "en": "winter",
        "zh": "冬季；年岁",
        "phonetic": "/ˈwɪntər/",
        "emoji": "❄️",
        "syllables": [
          "wint",
          "er"
        ],
        "tricky": "i"
      }
    ]
  },
  {
    "id": "ji-g4s1-u2",
    "edition": "joinin",
    "grade": "g4s1",
    "gradeLabel": "四年级上册",
    "unitLabel": "Unit 2",
    "title": "趣味捉迷藏",
    "icon": "⚽",
    "themeColor": "#10AC84",
    "bossSkin": "boss_dj",
    "bossName": "DJ 墨水大魔王",
    "sticker": {
      "id": "st-ji-g4s1-u2",
      "name": "捉迷藏冠军",
      "icon": "⚽",
      "desc": "攻克 Join In 四年级上册 Unit 2《趣味捉迷藏》解锁"
    },
    "words": [
      {
        "id": "ji-g4s1-u2-ah",
        "unitId": "ji-g4s1-u2",
        "en": "ah",
        "zh": "啊",
        "phonetic": "/ɑː/",
        "emoji": "⚽",
        "syllables": [
          "ah"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u2-any",
        "unitId": "ji-g4s1-u2",
        "en": "any",
        "zh": "任何的；所有的",
        "phonetic": "/ˈeni/",
        "emoji": "⚽",
        "syllables": [
          "a",
          "ny"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u2-ball",
        "unitId": "ji-g4s1-u2",
        "en": "ball",
        "zh": "球；舞会",
        "phonetic": "/bɔːl/",
        "emoji": "⚽",
        "syllables": [
          "ba",
          "ll"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u2-behind",
        "unitId": "ji-g4s1-u2",
        "en": "behind",
        "zh": "在……后面",
        "phonetic": "/bɪˈhaɪnd/",
        "emoji": "⚽",
        "syllables": [
          "be",
          "hind"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g4s1-u2-class",
        "unitId": "ji-g4s1-u2",
        "en": "class",
        "zh": "阶级；班级",
        "phonetic": "/klæs/",
        "emoji": "🏫",
        "syllables": [
          "cla",
          "ss"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u2-curtain",
        "unitId": "ji-g4s1-u2",
        "en": "curtain",
        "zh": "窗帘",
        "phonetic": "/ˈkɜːrtn/",
        "emoji": "⚽",
        "syllables": [
          "cu",
          "rt",
          "ain"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g4s1-u2-good-idea",
        "unitId": "ji-g4s1-u2",
        "en": "good idea",
        "zh": "好主意",
        "phonetic": "",
        "emoji": "⚽",
        "syllables": [
          "go",
          "od",
          "id",
          "ea"
        ],
        "tricky": "oo"
      },
      {
        "id": "ji-g4s1-u2-idea",
        "unitId": "ji-g4s1-u2",
        "en": "idea",
        "zh": "主意；想法",
        "phonetic": "/aɪˈdiːə/",
        "emoji": "⚽",
        "syllables": [
          "id",
          "ea"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s1-u2-in-front-of",
        "unitId": "ji-g4s1-u2",
        "en": "in front of",
        "zh": "在…的前面",
        "phonetic": "/ɪn frʌnt ʌv/",
        "emoji": "⚽",
        "syllables": [
          "in",
          "fro",
          "nt",
          "of"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s1-u2-it",
        "unitId": "ji-g4s1-u2",
        "en": "it",
        "zh": "它",
        "phonetic": "/ɪt/",
        "emoji": "⚽",
        "syllables": [
          "it"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s1-u2-mm",
        "unitId": "ji-g4s1-u2",
        "en": "mm",
        "zh": "毫米；缅甸的域名",
        "phonetic": "/m/",
        "emoji": "⚽",
        "syllables": [
          "mm"
        ],
        "tricky": "m"
      },
      {
        "id": "ji-g4s1-u2-on",
        "unitId": "ji-g4s1-u2",
        "en": "on",
        "zh": "在……上",
        "phonetic": "/ɑːn/",
        "emoji": "⚽",
        "syllables": [
          "on"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s1-u2-sir",
        "unitId": "ji-g4s1-u2",
        "en": "sir",
        "zh": "先生；爵士",
        "phonetic": "/sɜːr/",
        "emoji": "⚽",
        "syllables": [
          "s",
          "ir"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s1-u2-teacher",
        "unitId": "ji-g4s1-u2",
        "en": "teacher",
        "zh": "教师；导师",
        "phonetic": "/ˈtiːtʃər/",
        "emoji": "🏫",
        "syllables": [
          "te",
          "ac",
          "her"
        ],
        "tricky": "ea"
      },
      {
        "id": "ji-g4s1-u2-turn",
        "unitId": "ji-g4s1-u2",
        "en": "turn",
        "zh": "转弯；变化",
        "phonetic": "/tɜːrn/",
        "emoji": "⚽",
        "syllables": [
          "tu",
          "rn"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g4s1-u2-under",
        "unitId": "ji-g4s1-u2",
        "en": "under",
        "zh": "在……下面",
        "phonetic": "/ˈʌndər/",
        "emoji": "⚽",
        "syllables": [
          "und",
          "er"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g4s1-u2-wall",
        "unitId": "ji-g4s1-u2",
        "en": "wall",
        "zh": "墙壁；围墙",
        "phonetic": "/wɔːl/",
        "emoji": "⚽",
        "syllables": [
          "wa",
          "ll"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u2-well-done",
        "unitId": "ji-g4s1-u2",
        "en": "Well done!",
        "zh": "干得好！",
        "phonetic": "/ˌwel ˈdʌn/",
        "emoji": "⚽",
        "syllables": [
          "We",
          "ll",
          "done!"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g4s1-u2-what-about",
        "unitId": "ji-g4s1-u2",
        "en": "what about",
        "zh": "不；…怎样",
        "phonetic": "",
        "emoji": "⚽",
        "syllables": [
          "wh",
          "at",
          "abo",
          "ut"
        ],
        "tricky": "wh"
      }
    ]
  },
  {
    "id": "ji-g4s1-u3",
    "edition": "joinin",
    "grade": "g4s1",
    "gradeLabel": "四年级上册",
    "unitLabel": "Unit 3",
    "title": "零花钱数数",
    "icon": "🪙",
    "themeColor": "#FF6B6B",
    "bossSkin": "boss_octo",
    "bossName": "深海章鱼机甲王",
    "sticker": {
      "id": "st-ji-g4s1-u3",
      "name": "算数小财神",
      "icon": "🪙",
      "desc": "攻克 Join In 四年级上册 Unit 3《零花钱数数》解锁"
    },
    "words": [
      {
        "id": "ji-g4s1-u3-at",
        "unitId": "ji-g4s1-u3",
        "en": "at",
        "zh": "在(某处/某时)",
        "phonetic": "/ət/",
        "emoji": "🪙",
        "syllables": [
          "at"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u3-british",
        "unitId": "ji-g4s1-u3",
        "en": "British",
        "zh": "英国的",
        "phonetic": "/ˈbrɪtɪʃ/",
        "emoji": "🪙",
        "syllables": [
          "Br",
          "it",
          "ish"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s1-u3-coin",
        "unitId": "ji-g4s1-u3",
        "en": "coin",
        "zh": "硬币；钱币",
        "phonetic": "/kɔɪn/",
        "emoji": "🪙",
        "syllables": [
          "co",
          "in"
        ],
        "tricky": "oi"
      },
      {
        "id": "ji-g4s1-u3-dinner",
        "unitId": "ji-g4s1-u3",
        "en": "dinner",
        "zh": "晚餐；晚宴",
        "phonetic": "/ˈdɪnər/",
        "emoji": "🍽️",
        "syllables": [
          "dinn",
          "er"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s1-u3-eighty",
        "unitId": "ji-g4s1-u3",
        "en": "eighty",
        "zh": "八十",
        "phonetic": "/ˈeɪti/",
        "emoji": "🔢",
        "syllables": [
          "eigh",
          "ty"
        ],
        "tricky": "ei"
      },
      {
        "id": "ji-g4s1-u3-fifty",
        "unitId": "ji-g4s1-u3",
        "en": "fifty",
        "zh": "五十",
        "phonetic": "/ˈfɪfti/",
        "emoji": "🔢",
        "syllables": [
          "fif",
          "ty"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s1-u3-forty",
        "unitId": "ji-g4s1-u3",
        "en": "forty",
        "zh": "四十",
        "phonetic": "/ˈfɔːrti/",
        "emoji": "🔢",
        "syllables": [
          "for",
          "ty"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s1-u3-has-got",
        "unitId": "ji-g4s1-u3",
        "en": "has got",
        "zh": "有；拥有",
        "phonetic": "",
        "emoji": "🪙",
        "syllables": [
          "has",
          "got"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u3-his",
        "unitId": "ji-g4s1-u3",
        "en": "his",
        "zh": "他的",
        "phonetic": "/hɪz/",
        "emoji": "🪙",
        "syllables": [
          "h",
          "is"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s1-u3-hole",
        "unitId": "ji-g4s1-u3",
        "en": "hole",
        "zh": "洞；孔",
        "phonetic": "/hoʊl/",
        "emoji": "🪙",
        "syllables": [
          "ho",
          "le"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s1-u3-how-much",
        "unitId": "ji-g4s1-u3",
        "en": "how much",
        "zh": "多少",
        "phonetic": "/haʊ mʌtʃ/",
        "emoji": "🪙",
        "syllables": [
          "how",
          "mu",
          "ch"
        ],
        "tricky": "ow"
      },
      {
        "id": "ji-g4s1-u3-hundred",
        "unitId": "ji-g4s1-u3",
        "en": "hundred",
        "zh": "百；百个",
        "phonetic": "/ˈhʌndrəd/",
        "emoji": "🔢",
        "syllables": [
          "hu",
          "nd",
          "red"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g4s1-u3-live",
        "unitId": "ji-g4s1-u3",
        "en": "live",
        "zh": "居住；生活",
        "phonetic": "/lɪv/",
        "emoji": "🪙",
        "syllables": [
          "li",
          "ve"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s1-u3-london-zoo",
        "unitId": "ji-g4s1-u3",
        "en": "London Zoo",
        "zh": "伦敦动物园；英国伦敦动物园",
        "phonetic": "",
        "emoji": "🦁",
        "syllables": [
          "Lond",
          "on",
          "Zoo"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s1-u3-look-for",
        "unitId": "ji-g4s1-u3",
        "en": "look for",
        "zh": "寻找；探索",
        "phonetic": "/ˈlʊk fɔːr/",
        "emoji": "🪙",
        "syllables": [
          "lo",
          "ok",
          "for"
        ],
        "tricky": "oo"
      },
      {
        "id": "ji-g4s1-u3-lunch",
        "unitId": "ji-g4s1-u3",
        "en": "lunch",
        "zh": "午餐；午饭",
        "phonetic": "/lʌntʃ/",
        "emoji": "🍽️",
        "syllables": [
          "lun",
          "ch"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g4s1-u3-minus",
        "unitId": "ji-g4s1-u3",
        "en": "minus",
        "zh": "减；减去",
        "phonetic": "/ˈmaɪnəs/",
        "emoji": "🪙",
        "syllables": [
          "mi",
          "nus"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s1-u3-money",
        "unitId": "ji-g4s1-u3",
        "en": "money",
        "zh": "钱；货币",
        "phonetic": "/ˈmʌni/",
        "emoji": "🪙",
        "syllables": [
          "mo",
          "ney"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s1-u3-ninety",
        "unitId": "ji-g4s1-u3",
        "en": "ninety",
        "zh": "九十",
        "phonetic": "/ˈnaɪnti/",
        "emoji": "🔢",
        "syllables": [
          "ni",
          "ne",
          "ty"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s1-u3-plus",
        "unitId": "ji-g4s1-u3",
        "en": "plus",
        "zh": "加；加上",
        "phonetic": "/plʌs/",
        "emoji": "🪙",
        "syllables": [
          "pl",
          "us"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g4s1-u3-pocket",
        "unitId": "ji-g4s1-u3",
        "en": "pocket",
        "zh": "口袋；钱",
        "phonetic": "/ˈpɑːkɪt/",
        "emoji": "🪙",
        "syllables": [
          "pock",
          "et"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s1-u3-seventy",
        "unitId": "ji-g4s1-u3",
        "en": "seventy",
        "zh": "七十",
        "phonetic": "/ˈsev(ə)nti/",
        "emoji": "🔢",
        "syllables": [
          "se",
          "ve",
          "nty"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g4s1-u3-shop",
        "unitId": "ji-g4s1-u3",
        "en": "shop",
        "zh": "商店；店铺",
        "phonetic": "/ʃɑːp/",
        "emoji": "🪙",
        "syllables": [
          "sh",
          "op"
        ],
        "tricky": "sh"
      },
      {
        "id": "ji-g4s1-u3-sixty",
        "unitId": "ji-g4s1-u3",
        "en": "sixty",
        "zh": "六十",
        "phonetic": "/ˈsɪksti/",
        "emoji": "🔢",
        "syllables": [
          "six",
          "ty"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s1-u3-song",
        "unitId": "ji-g4s1-u3",
        "en": "song",
        "zh": "歌曲；歌唱",
        "phonetic": "/sɔŋ/",
        "emoji": "🎵",
        "syllables": [
          "so",
          "ng"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s1-u3-take",
        "unitId": "ji-g4s1-u3",
        "en": "take",
        "zh": "拿；获得",
        "phonetic": "/teɪk/",
        "emoji": "🪙",
        "syllables": [
          "ta",
          "ke"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u3-thirty",
        "unitId": "ji-g4s1-u3",
        "en": "thirty",
        "zh": "三十",
        "phonetic": "/ˈθɜːrti/",
        "emoji": "🔢",
        "syllables": [
          "thi",
          "rty"
        ],
        "tricky": "th"
      },
      {
        "id": "ji-g4s1-u3-to",
        "unitId": "ji-g4s1-u3",
        "en": "to",
        "zh": "向；到",
        "phonetic": "/tə/",
        "emoji": "🪙",
        "syllables": [
          "to"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s1-u3-wonderful",
        "unitId": "ji-g4s1-u3",
        "en": "wonderful",
        "zh": "极好的；精彩的",
        "phonetic": "/ˈwʌndərf(ə)l/",
        "emoji": "🪙",
        "syllables": [
          "wond",
          "erf",
          "ul"
        ],
        "tricky": "o"
      }
    ]
  },
  {
    "id": "ji-g4s1-u4",
    "edition": "joinin",
    "grade": "g4s1",
    "gradeLabel": "四年级上册",
    "unitLabel": "Unit 4",
    "title": "校园开放日",
    "icon": "💻",
    "themeColor": "#A55EEA",
    "bossSkin": "boss_dino",
    "bossName": "积木暴龙霸王",
    "sticker": {
      "id": "st-ji-g4s1-u4",
      "name": "校园导游员",
      "icon": "💻",
      "desc": "攻克 Join In 四年级上册 Unit 4《校园开放日》解锁"
    },
    "words": [
      {
        "id": "ji-g4s1-u4-art",
        "unitId": "ji-g4s1-u4",
        "en": "art",
        "zh": "美术；艺术",
        "phonetic": "/ɑːrt/",
        "emoji": "✏️",
        "syllables": [
          "a",
          "rt"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u4-canteen",
        "unitId": "ji-g4s1-u4",
        "en": "canteen",
        "zh": "食堂；小卖部",
        "phonetic": "/kænˈtiːn/",
        "emoji": "💻",
        "syllables": [
          "ca",
          "nt",
          "een"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u4-china",
        "unitId": "ji-g4s1-u4",
        "en": "China",
        "zh": "中国",
        "phonetic": "/ˈtʃaɪnə/",
        "emoji": "🌍",
        "syllables": [
          "Chi",
          "na"
        ],
        "tricky": "Ch"
      },
      {
        "id": "ji-g4s1-u4-class",
        "unitId": "ji-g4s1-u4",
        "en": "class",
        "zh": "阶级；班级",
        "phonetic": "/klæs/",
        "emoji": "🏫",
        "syllables": [
          "cla",
          "ss"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u4-computer",
        "unitId": "ji-g4s1-u4",
        "en": "computer",
        "zh": "计算机；电脑",
        "phonetic": "/kəmˈpjuːtər/",
        "emoji": "💻",
        "syllables": [
          "comp",
          "u",
          "ter"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s1-u4-cool",
        "unitId": "ji-g4s1-u4",
        "en": "cool",
        "zh": "凉爽的；酷的",
        "phonetic": "/kuːl/",
        "emoji": "🍁",
        "syllables": [
          "co",
          "ol"
        ],
        "tricky": "oo"
      },
      {
        "id": "ji-g4s1-u4-gym",
        "unitId": "ji-g4s1-u4",
        "en": "gym",
        "zh": "体育馆",
        "phonetic": "/dʒɪm/",
        "emoji": "💻",
        "syllables": [
          "g",
          "ym"
        ],
        "tricky": "ym"
      },
      {
        "id": "ji-g4s1-u4-head-teacher",
        "unitId": "ji-g4s1-u4",
        "en": "head teacher",
        "zh": "校长；班主任",
        "phonetic": "",
        "emoji": "🏫",
        "syllables": [
          "he",
          "ad",
          "te",
          "ac",
          "her"
        ],
        "tricky": "ea"
      },
      {
        "id": "ji-g4s1-u4-help",
        "unitId": "ji-g4s1-u4",
        "en": "help",
        "zh": "帮助；补救办法",
        "phonetic": "/help/",
        "emoji": "💻",
        "syllables": [
          "he",
          "lp"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g4s1-u4-here",
        "unitId": "ji-g4s1-u4",
        "en": "here",
        "zh": "这里；在这里",
        "phonetic": "/hɪr/",
        "emoji": "💻",
        "syllables": [
          "he",
          "re"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g4s1-u4-japan",
        "unitId": "ji-g4s1-u4",
        "en": "Japan",
        "zh": "日本",
        "phonetic": "/dʒəˈpæn/",
        "emoji": "💻",
        "syllables": [
          "Ja",
          "pan"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u4-library",
        "unitId": "ji-g4s1-u4",
        "en": "library",
        "zh": "图书馆；藏书室",
        "phonetic": "/ˈlaɪbreri/",
        "emoji": "📖",
        "syllables": [
          "libr",
          "a",
          "ry"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s1-u4-of",
        "unitId": "ji-g4s1-u4",
        "en": "of",
        "zh": "关于；属于",
        "phonetic": "/əv/",
        "emoji": "💻",
        "syllables": [
          "of"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s1-u4-often",
        "unitId": "ji-g4s1-u4",
        "en": "often",
        "zh": "常常；时常",
        "phonetic": "/ˈɔːf(ə)n/",
        "emoji": "💻",
        "syllables": [
          "oft",
          "en"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s1-u4-or",
        "unitId": "ji-g4s1-u4",
        "en": "or",
        "zh": "或者；还是",
        "phonetic": "/ɔːr/",
        "emoji": "💻",
        "syllables": [
          "or"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s1-u4-our",
        "unitId": "ji-g4s1-u4",
        "en": "our",
        "zh": "我们的",
        "phonetic": "/ɑːr/",
        "emoji": "💻",
        "syllables": [
          "o",
          "ur"
        ],
        "tricky": "our"
      },
      {
        "id": "ji-g4s1-u4-play",
        "unitId": "ji-g4s1-u4",
        "en": "play",
        "zh": "玩耍；戏剧",
        "phonetic": "/pleɪ/",
        "emoji": "💻",
        "syllables": [
          "pl",
          "ay"
        ],
        "tricky": "ay"
      },
      {
        "id": "ji-g4s1-u4-playground",
        "unitId": "ji-g4s1-u4",
        "en": "playground",
        "zh": "运动场；操场",
        "phonetic": "/ˈpleɪɡraʊnd/",
        "emoji": "💻",
        "syllables": [
          "pla",
          "ygr",
          "ound"
        ],
        "tricky": "ay"
      },
      {
        "id": "ji-g4s1-u4-sport",
        "unitId": "ji-g4s1-u4",
        "en": "sport",
        "zh": "运动；游戏",
        "phonetic": "/spɔːrt/",
        "emoji": "⚽",
        "syllables": [
          "spo",
          "rt"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s1-u4-stop",
        "unitId": "ji-g4s1-u4",
        "en": "stop",
        "zh": "停止；车站",
        "phonetic": "/stɑːp/",
        "emoji": "💻",
        "syllables": [
          "st",
          "op"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s1-u4-their",
        "unitId": "ji-g4s1-u4",
        "en": "their",
        "zh": "他们的",
        "phonetic": "/ðer/",
        "emoji": "💻",
        "syllables": [
          "the",
          "ir"
        ],
        "tricky": "th"
      }
    ]
  },
  {
    "id": "ji-g4s1-u5",
    "edition": "joinin",
    "grade": "g4s1",
    "gradeLabel": "四年级上册",
    "unitLabel": "Unit 5",
    "title": "才艺挑战赛",
    "icon": "🏀",
    "themeColor": "#00D2D3",
    "bossSkin": "boss_dj",
    "bossName": "DJ 墨水大魔王",
    "sticker": {
      "id": "st-ji-g4s1-u5",
      "name": "挑战小勇士",
      "icon": "🏀",
      "desc": "攻克 Join In 四年级上册 Unit 5《才艺挑战赛》解锁"
    },
    "words": [
      {
        "id": "ji-g4s1-u5-basketball",
        "unitId": "ji-g4s1-u5",
        "en": "basketball",
        "zh": "篮球；篮球运动",
        "phonetic": "/ˈbæskɪtbɔːl/",
        "emoji": "⚽",
        "syllables": [
          "bask",
          "etb",
          "all"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u5-bow-and-arrow",
        "unitId": "ji-g4s1-u5",
        "en": "bow and arrow",
        "zh": "弓和箭",
        "phonetic": "/bəu/",
        "emoji": "🏀",
        "syllables": [
          "bow",
          "and",
          "arr",
          "ow"
        ],
        "tricky": "ow"
      },
      {
        "id": "ji-g4s1-u5-brother",
        "unitId": "ji-g4s1-u5",
        "en": "brother",
        "zh": "兄弟；同事",
        "phonetic": "/ˈbrʌðər/",
        "emoji": "👨‍👩‍👧",
        "syllables": [
          "br",
          "ot",
          "her"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s1-u5-can-t",
        "unitId": "ji-g4s1-u5",
        "en": "can't",
        "zh": "不能；不会",
        "phonetic": "",
        "emoji": "🏀",
        "syllables": [
          "can't"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u5-can-not",
        "unitId": "ji-g4s1-u5",
        "en": "can not",
        "zh": "不能；不会",
        "phonetic": "",
        "emoji": "🏀",
        "syllables": [
          "can",
          "not"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u5-dare",
        "unitId": "ji-g4s1-u5",
        "en": "dare",
        "zh": "挑战；挑动",
        "phonetic": "/der/",
        "emoji": "🏀",
        "syllables": [
          "da",
          "re"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u5-drive",
        "unitId": "ji-g4s1-u5",
        "en": "drive",
        "zh": "驱动器；驾车",
        "phonetic": "/draɪv/",
        "emoji": "🚗",
        "syllables": [
          "dri",
          "ve"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s1-u5-duck",
        "unitId": "ji-g4s1-u5",
        "en": "duck",
        "zh": "鸭子",
        "phonetic": "/dʌk/",
        "emoji": "🦆",
        "syllables": [
          "du",
          "ck"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g4s1-u5-first",
        "unitId": "ji-g4s1-u5",
        "en": "first",
        "zh": "第一",
        "phonetic": "/fɜːrst/",
        "emoji": "🏅",
        "syllables": [
          "fir",
          "st"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s1-u5-fly",
        "unitId": "ji-g4s1-u5",
        "en": "fly",
        "zh": "飞；放飞",
        "phonetic": "/flaɪ/",
        "emoji": "✈️",
        "syllables": [
          "f",
          "ly"
        ],
        "tricky": "ly"
      },
      {
        "id": "ji-g4s1-u5-free",
        "unitId": "ji-g4s1-u5",
        "en": "free",
        "zh": "免费的；自由的",
        "phonetic": "/friː/",
        "emoji": "🏀",
        "syllables": [
          "fr",
          "ee"
        ],
        "tricky": "ee"
      },
      {
        "id": "ji-g4s1-u5-genius",
        "unitId": "ji-g4s1-u5",
        "en": "genius",
        "zh": "天才；天赋",
        "phonetic": "/ˈdʒiːniəs/",
        "emoji": "🏀",
        "syllables": [
          "ge",
          "nius"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g4s1-u5-girl",
        "unitId": "ji-g4s1-u5",
        "en": "girl",
        "zh": "女孩；姑娘",
        "phonetic": "/ɡɜːrl/",
        "emoji": "🏀",
        "syllables": [
          "gi",
          "rl"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s1-u5-in",
        "unitId": "ji-g4s1-u5",
        "en": "in",
        "zh": "在……里",
        "phonetic": "/ɪn/",
        "emoji": "🏀",
        "syllables": [
          "in"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s1-u5-i-dare-you",
        "unitId": "ji-g4s1-u5",
        "en": "I dare you ...",
        "zh": "我赌你不敢……",
        "phonetic": "",
        "emoji": "🏀",
        "syllables": [
          "I",
          "da",
          "re",
          "you"
        ],
        "tricky": "I"
      },
      {
        "id": "ji-g4s1-u5-never",
        "unitId": "ji-g4s1-u5",
        "en": "never",
        "zh": "从未；决不",
        "phonetic": "/ˈnevər/",
        "emoji": "🏀",
        "syllables": [
          "ne",
          "ver"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g4s1-u5-piano",
        "unitId": "ji-g4s1-u5",
        "en": "piano",
        "zh": "钢琴",
        "phonetic": "/piˈænoʊ/",
        "emoji": "🎵",
        "syllables": [
          "pia",
          "no"
        ],
        "tricky": "ia"
      },
      {
        "id": "ji-g4s1-u5-play",
        "unitId": "ji-g4s1-u5",
        "en": "play",
        "zh": "玩耍；戏剧",
        "phonetic": "/pleɪ/",
        "emoji": "🏀",
        "syllables": [
          "pl",
          "ay"
        ],
        "tricky": "ay"
      },
      {
        "id": "ji-g4s1-u5-pupil",
        "unitId": "ji-g4s1-u5",
        "en": "pupil",
        "zh": "学生；瞳孔",
        "phonetic": "/ˈpjuːpl/",
        "emoji": "🏀",
        "syllables": [
          "pu",
          "pil"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g4s1-u5-racing-car",
        "unitId": "ji-g4s1-u5",
        "en": "racing car",
        "zh": "赛车",
        "phonetic": "",
        "emoji": "🚗",
        "syllables": [
          "ra",
          "cing",
          "car"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u5-right",
        "unitId": "ji-g4s1-u5",
        "en": "right",
        "zh": "右；正确的",
        "phonetic": "/raɪt/",
        "emoji": "🏀",
        "syllables": [
          "rig",
          "ht"
        ],
        "tricky": "igh"
      },
      {
        "id": "ji-g4s1-u5-shoot",
        "unitId": "ji-g4s1-u5",
        "en": "shoot",
        "zh": "射击；摄影",
        "phonetic": "/ʃuːt/",
        "emoji": "🏀",
        "syllables": [
          "sho",
          "ot"
        ],
        "tricky": "sh"
      },
      {
        "id": "ji-g4s1-u5-sister",
        "unitId": "ji-g4s1-u5",
        "en": "sister",
        "zh": "姐妹；修女",
        "phonetic": "/ˈsɪstər/",
        "emoji": "👨‍👩‍👧",
        "syllables": [
          "sist",
          "er"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s1-u5-ski",
        "unitId": "ji-g4s1-u5",
        "en": "ski",
        "zh": "滑雪橇；滑雪",
        "phonetic": "/skiː/",
        "emoji": "🏀",
        "syllables": [
          "s",
          "ki"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s1-u5-stand-on-one-s-head",
        "unitId": "ji-g4s1-u5",
        "en": "stand on one's head",
        "zh": "倒立；讲怪话",
        "phonetic": "",
        "emoji": "😊",
        "syllables": [
          "sta",
          "nd",
          "on",
          "one's",
          "he",
          "ad"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u5-superstar",
        "unitId": "ji-g4s1-u5",
        "en": "superstar",
        "zh": "超级明星；巨星",
        "phonetic": "/ˈsuːpərstɑːr/",
        "emoji": "🏀",
        "syllables": [
          "su",
          "pers",
          "tar"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g4s1-u5-table-tennis",
        "unitId": "ji-g4s1-u5",
        "en": "table tennis",
        "zh": "乒乓球运动",
        "phonetic": "/ˈteɪbl tenɪs/",
        "emoji": "🛋️",
        "syllables": [
          "tab",
          "le",
          "tenn",
          "is"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u5-thanks",
        "unitId": "ji-g4s1-u5",
        "en": "thanks",
        "zh": "谢谢",
        "phonetic": "/θæŋks/",
        "emoji": "🏀",
        "syllables": [
          "tha",
          "nks"
        ],
        "tricky": "th"
      },
      {
        "id": "ji-g4s1-u5-time",
        "unitId": "ji-g4s1-u5",
        "en": "time",
        "zh": "时间",
        "phonetic": "/taɪm/",
        "emoji": "⏰",
        "syllables": [
          "ti",
          "me"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s1-u5-try",
        "unitId": "ji-g4s1-u5",
        "en": "try",
        "zh": "尝试；努力",
        "phonetic": "/traɪ/",
        "emoji": "🏀",
        "syllables": [
          "t",
          "ry"
        ],
        "tricky": "ry"
      },
      {
        "id": "ji-g4s1-u5-winner",
        "unitId": "ji-g4s1-u5",
        "en": "winner",
        "zh": "胜利者",
        "phonetic": "/ˈwɪnər/",
        "emoji": "🏀",
        "syllables": [
          "winn",
          "er"
        ],
        "tricky": "i"
      }
    ]
  },
  {
    "id": "ji-g4s1-u6",
    "edition": "joinin",
    "grade": "g4s1",
    "gradeLabel": "四年级上册",
    "unitLabel": "Unit 6",
    "title": "图形游乐场",
    "icon": "🎲",
    "themeColor": "#FF9FF3",
    "bossSkin": "boss_octo",
    "bossName": "深海章鱼机甲王",
    "sticker": {
      "id": "st-ji-g4s1-u6",
      "name": "几何小魔方",
      "icon": "🎲",
      "desc": "攻克 Join In 四年级上册 Unit 6《图形游乐场》解锁"
    },
    "words": [
      {
        "id": "ji-g4s1-u6-again",
        "unitId": "ji-g4s1-u6",
        "en": "again",
        "zh": "又；此外",
        "phonetic": "/əˈɡen/",
        "emoji": "🎲",
        "syllables": [
          "aga",
          "in"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u6-all",
        "unitId": "ji-g4s1-u6",
        "en": "all",
        "zh": "全部；都",
        "phonetic": "/ɔːl/",
        "emoji": "🎲",
        "syllables": [
          "a",
          "ll"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u6-as",
        "unitId": "ji-g4s1-u6",
        "en": "as",
        "zh": "因为；随着",
        "phonetic": "/əz/",
        "emoji": "🎲",
        "syllables": [
          "as"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u6-circle",
        "unitId": "ji-g4s1-u6",
        "en": "circle",
        "zh": "循环；周期",
        "phonetic": "/ˈsɜːrkl/",
        "emoji": "🎲",
        "syllables": [
          "circ",
          "le"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s1-u6-cm",
        "unitId": "ji-g4s1-u6",
        "en": "cm",
        "zh": "厘米",
        "phonetic": "",
        "emoji": "📏",
        "syllables": [
          "cm"
        ],
        "tricky": "c"
      },
      {
        "id": "ji-g4s1-u6-centimetre",
        "unitId": "ji-g4s1-u6",
        "en": "centimetre",
        "zh": "厘米",
        "phonetic": "/ˈsentɪmiːtər/",
        "emoji": "📏",
        "syllables": [
          "cent",
          "i",
          "metre"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g4s1-u6-dice",
        "unitId": "ji-g4s1-u6",
        "en": "dice",
        "zh": "骰子",
        "phonetic": "/daɪs/",
        "emoji": "🎲",
        "syllables": [
          "di",
          "ce"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s1-u6-drop",
        "unitId": "ji-g4s1-u6",
        "en": "drop",
        "zh": "掉落；水滴",
        "phonetic": "/drɑːp/",
        "emoji": "🎲",
        "syllables": [
          "dr",
          "op"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s1-u6-farm",
        "unitId": "ji-g4s1-u6",
        "en": "farm",
        "zh": "农场；农家",
        "phonetic": "/fɑːrm/",
        "emoji": "🎲",
        "syllables": [
          "fa",
          "rm"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u6-fete",
        "unitId": "ji-g4s1-u6",
        "en": "fete",
        "zh": "祭祀；庆祝",
        "phonetic": "/feɪt/",
        "emoji": "🎲",
        "syllables": [
          "fe",
          "te"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g4s1-u6-fix",
        "unitId": "ji-g4s1-u6",
        "en": "fix",
        "zh": "困境；方位",
        "phonetic": "/fɪks/",
        "emoji": "🎲",
        "syllables": [
          "f",
          "ix"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s1-u6-fold",
        "unitId": "ji-g4s1-u6",
        "en": "fold",
        "zh": "折痕；信徒",
        "phonetic": "/foʊld/",
        "emoji": "🎲",
        "syllables": [
          "fo",
          "ld"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s1-u6-from",
        "unitId": "ji-g4s1-u6",
        "en": "from",
        "zh": "来自；从",
        "phonetic": "/frəm/",
        "emoji": "🎲",
        "syllables": [
          "fr",
          "om"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s1-u6-full",
        "unitId": "ji-g4s1-u6",
        "en": "full",
        "zh": "全部；完整",
        "phonetic": "/fʊl/",
        "emoji": "🎲",
        "syllables": [
          "fu",
          "ll"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g4s1-u6-have",
        "unitId": "ji-g4s1-u6",
        "en": "have",
        "zh": "已经；有",
        "phonetic": "/həv/",
        "emoji": "🎲",
        "syllables": [
          "ha",
          "ve"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u6-helicopter",
        "unitId": "ji-g4s1-u6",
        "en": "helicopter",
        "zh": "直升飞机；由直升机运送",
        "phonetic": "/ˈhelɪkɑːptər/",
        "emoji": "🎲",
        "syllables": [
          "he",
          "li",
          "copter"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g4s1-u6-here",
        "unitId": "ji-g4s1-u6",
        "en": "here",
        "zh": "这里；在这里",
        "phonetic": "/hɪr/",
        "emoji": "🎲",
        "syllables": [
          "he",
          "re"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g4s1-u6-in",
        "unitId": "ji-g4s1-u6",
        "en": "in",
        "zh": "在……里",
        "phonetic": "/ɪn/",
        "emoji": "🎲",
        "syllables": [
          "in"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s1-u6-line",
        "unitId": "ji-g4s1-u6",
        "en": "line",
        "zh": "路线；航线",
        "phonetic": "/laɪn/",
        "emoji": "🎲",
        "syllables": [
          "li",
          "ne"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s1-u6-london",
        "unitId": "ji-g4s1-u6",
        "en": "London",
        "zh": "伦敦",
        "phonetic": "/ˈlʌndən/",
        "emoji": "🎲",
        "syllables": [
          "Lond",
          "on"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s1-u6-miss",
        "unitId": "ji-g4s1-u6",
        "en": "miss",
        "zh": "女士；小姐",
        "phonetic": "/mɪs/",
        "emoji": "🎲",
        "syllables": [
          "mi",
          "ss"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s1-u6-month",
        "unitId": "ji-g4s1-u6",
        "en": "month",
        "zh": "月；一个月的时间",
        "phonetic": "/mʌnθ/",
        "emoji": "🎲",
        "syllables": [
          "mon",
          "th"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s1-u6-name",
        "unitId": "ji-g4s1-u6",
        "en": "name",
        "zh": "名称；名字",
        "phonetic": "/neɪm/",
        "emoji": "🎲",
        "syllables": [
          "na",
          "me"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u6-other",
        "unitId": "ji-g4s1-u6",
        "en": "other",
        "zh": "其他的；另外的",
        "phonetic": "/ˈʌðər/",
        "emoji": "🎲",
        "syllables": [
          "oth",
          "er"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s1-u6-page",
        "unitId": "ji-g4s1-u6",
        "en": "page",
        "zh": "页；记录",
        "phonetic": "/peɪdʒ/",
        "emoji": "🎲",
        "syllables": [
          "pa",
          "ge"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u6-paper-clip",
        "unitId": "ji-g4s1-u6",
        "en": "paper clip",
        "zh": "回形针；纸夹",
        "phonetic": "/ˈpeɪpər klɪp/",
        "emoji": "🎲",
        "syllables": [
          "pa",
          "per",
          "cl",
          "ip"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u6-parent",
        "unitId": "ji-g4s1-u6",
        "en": "parent",
        "zh": "父亲；父母亲",
        "phonetic": "/ˈperənt/",
        "emoji": "🎲",
        "syllables": [
          "pa",
          "rent"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u6-picture",
        "unitId": "ji-g4s1-u6",
        "en": "picture",
        "zh": "照片；图画",
        "phonetic": "/ˈpɪktʃər/",
        "emoji": "🎬",
        "syllables": [
          "pict",
          "u",
          "re"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s1-u6-rectangle",
        "unitId": "ji-g4s1-u6",
        "en": "rectangle",
        "zh": "矩形；长方形",
        "phonetic": "/ˈrektæŋɡl/",
        "emoji": "🎲",
        "syllables": [
          "rect",
          "ang",
          "le"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g4s1-u6-round",
        "unitId": "ji-g4s1-u6",
        "en": "round",
        "zh": "圆；循环",
        "phonetic": "/raʊnd/",
        "emoji": "🎲",
        "syllables": [
          "rou",
          "nd"
        ],
        "tricky": "ou"
      },
      {
        "id": "ji-g4s1-u6-same",
        "unitId": "ji-g4s1-u6",
        "en": "same",
        "zh": "相同的；同一的",
        "phonetic": "/seɪm/",
        "emoji": "🎲",
        "syllables": [
          "sa",
          "me"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u6-sell",
        "unitId": "ji-g4s1-u6",
        "en": "sell",
        "zh": "销售；失望",
        "phonetic": "/sel/",
        "emoji": "🎲",
        "syllables": [
          "se",
          "ll"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g4s1-u6-shape",
        "unitId": "ji-g4s1-u6",
        "en": "shape",
        "zh": "形状；模型",
        "phonetic": "/ʃeɪp/",
        "emoji": "🎲",
        "syllables": [
          "sha",
          "pe"
        ],
        "tricky": "sh"
      },
      {
        "id": "ji-g4s1-u6-square",
        "unitId": "ji-g4s1-u6",
        "en": "square",
        "zh": "平方；广场",
        "phonetic": "/skwer/",
        "emoji": "🎲",
        "syllables": [
          "squa",
          "re"
        ],
        "tricky": "qu"
      },
      {
        "id": "ji-g4s1-u6-strip",
        "unitId": "ji-g4s1-u6",
        "en": "strip",
        "zh": "带；条状",
        "phonetic": "/strɪp/",
        "emoji": "🎲",
        "syllables": [
          "str",
          "ip"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s1-u6-telephone",
        "unitId": "ji-g4s1-u6",
        "en": "telephone",
        "zh": "电话；电话机",
        "phonetic": "/ˈtelɪfoʊn/",
        "emoji": "🎲",
        "syllables": [
          "te",
          "leph",
          "one"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g4s1-u6-triangle",
        "unitId": "ji-g4s1-u6",
        "en": "triangle",
        "zh": "三角；三角关系",
        "phonetic": "/ˈtraɪæŋɡl/",
        "emoji": "🎲",
        "syllables": [
          "tr",
          "ian",
          "gle"
        ],
        "tricky": "ia"
      },
      {
        "id": "ji-g4s1-u6-turn",
        "unitId": "ji-g4s1-u6",
        "en": "turn",
        "zh": "转弯；变化",
        "phonetic": "/tɜːrn/",
        "emoji": "🎲",
        "syllables": [
          "tu",
          "rn"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g4s1-u6-use",
        "unitId": "ji-g4s1-u6",
        "en": "use",
        "zh": "使用；用途",
        "phonetic": "/juːz/",
        "emoji": "🎲",
        "syllables": [
          "u",
          "se"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g4s1-u6-used",
        "unitId": "ji-g4s1-u6",
        "en": "used",
        "zh": "用；过去常做",
        "phonetic": "/juːst/",
        "emoji": "🎲",
        "syllables": [
          "us",
          "ed"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g4s1-u6-watch",
        "unitId": "ji-g4s1-u6",
        "en": "watch",
        "zh": "手表；观看",
        "phonetic": "/wɑːtʃ/",
        "emoji": "⏰",
        "syllables": [
          "wat",
          "ch"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u6-way",
        "unitId": "ji-g4s1-u6",
        "en": "way",
        "zh": "方法；道路",
        "phonetic": "/weɪ/",
        "emoji": "🎲",
        "syllables": [
          "w",
          "ay"
        ],
        "tricky": "ay"
      }
    ]
  },
  {
    "id": "ji-g4s1-u7",
    "edition": "joinin",
    "grade": "g4s1",
    "gradeLabel": "四年级上册",
    "unitLabel": "拓展篇",
    "title": "童话舞台秀",
    "icon": "🎭",
    "themeColor": "#F368E0",
    "bossSkin": "boss_dino",
    "bossName": "积木暴龙霸王",
    "sticker": {
      "id": "st-ji-g4s1-u7",
      "name": "童话小导演",
      "icon": "🎭",
      "desc": "攻克 Join In 四年级上册 拓展篇《童话舞台秀》解锁"
    },
    "words": [
      {
        "id": "ji-g4s1-u7-around",
        "unitId": "ji-g4s1-u7",
        "en": "around",
        "zh": "四处；在…周围",
        "phonetic": "/əˈraʊnd/",
        "emoji": "🎭",
        "syllables": [
          "aro",
          "und"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u7-atishoo",
        "unitId": "ji-g4s1-u7",
        "en": "atishoo",
        "zh": "阿嚏(打喷嚏声)",
        "phonetic": "/əˈtɪʃuː/",
        "emoji": "🎭",
        "syllables": [
          "at",
          "is",
          "hoo"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u7-be-quiet",
        "unitId": "ji-g4s1-u7",
        "en": "Be quiet.",
        "zh": "请安静。",
        "phonetic": "",
        "emoji": "🎭",
        "syllables": [
          "Be",
          "quiet."
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g4s1-u7-blazer",
        "unitId": "ji-g4s1-u7",
        "en": "blazer",
        "zh": "西装外套",
        "phonetic": "/ˈbleɪzər/",
        "emoji": "👕",
        "syllables": [
          "bla",
          "zer"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u7-bless-you",
        "unitId": "ji-g4s1-u7",
        "en": "Bless you!",
        "zh": "保佑你！(打喷嚏用语)",
        "phonetic": "",
        "emoji": "🎭",
        "syllables": [
          "Ble",
          "ss",
          "y",
          "ou!"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g4s1-u7-cardigan",
        "unitId": "ji-g4s1-u7",
        "en": "cardigan",
        "zh": "开襟毛衣",
        "phonetic": "/ˈkɑːrdɪɡən/",
        "emoji": "👕",
        "syllables": [
          "card",
          "i",
          "gan"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u7-carry",
        "unitId": "ji-g4s1-u7",
        "en": "carry",
        "zh": "运载；进位",
        "phonetic": "/ˈkæri/",
        "emoji": "🎭",
        "syllables": [
          "car",
          "ry"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u7-chimney",
        "unitId": "ji-g4s1-u7",
        "en": "chimney",
        "zh": "烟囱",
        "phonetic": "/ˈtʃɪmni/",
        "emoji": "🎭",
        "syllables": [
          "ch",
          "im",
          "ney"
        ],
        "tricky": "ch"
      },
      {
        "id": "ji-g4s1-u7-chorus",
        "unitId": "ji-g4s1-u7",
        "en": "chorus",
        "zh": "合唱队；齐声",
        "phonetic": "/ˈkɔːrəs/",
        "emoji": "🎭",
        "syllables": [
          "cho",
          "rus"
        ],
        "tricky": "ch"
      },
      {
        "id": "ji-g4s1-u7-cold",
        "unitId": "ji-g4s1-u7",
        "en": "cold",
        "zh": "寒冷的；感冒",
        "phonetic": "/kəʊld/",
        "emoji": "❄️",
        "syllables": [
          "co",
          "ld"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s1-u7-cup",
        "unitId": "ji-g4s1-u7",
        "en": "cup",
        "zh": "杯子；奖杯",
        "phonetic": "/kʌp/",
        "emoji": "🎭",
        "syllables": [
          "c",
          "up"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g4s1-u7-dear",
        "unitId": "ji-g4s1-u7",
        "en": "dear",
        "zh": "亲爱的",
        "phonetic": "/dɪr/",
        "emoji": "🎭",
        "syllables": [
          "de",
          "ar"
        ],
        "tricky": "ear"
      },
      {
        "id": "ji-g4s1-u7-down",
        "unitId": "ji-g4s1-u7",
        "en": "down",
        "zh": "沿着；往下",
        "phonetic": "/daʊn/",
        "emoji": "🎭",
        "syllables": [
          "do",
          "wn"
        ],
        "tricky": "ow"
      },
      {
        "id": "ji-g4s1-u7-end",
        "unitId": "ji-g4s1-u7",
        "en": "end",
        "zh": "结束；末端",
        "phonetic": "/end/",
        "emoji": "🎭",
        "syllables": [
          "e",
          "nd"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g4s1-u7-enter",
        "unitId": "ji-g4s1-u7",
        "en": "enter",
        "zh": "输入；回车",
        "phonetic": "/ˈentər/",
        "emoji": "🎭",
        "syllables": [
          "ent",
          "er"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g4s1-u7-every",
        "unitId": "ji-g4s1-u7",
        "en": "every",
        "zh": "每一的；每个的",
        "phonetic": "/ˈevri/",
        "emoji": "🎭",
        "syllables": [
          "eve",
          "ry"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g4s1-u7-fall",
        "unitId": "ji-g4s1-u7",
        "en": "fall",
        "zh": "秋天；落下",
        "phonetic": "/fɔːl/",
        "emoji": "🍁",
        "syllables": [
          "fa",
          "ll"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u7-fall-asleep",
        "unitId": "ji-g4s1-u7",
        "en": "fall asleep",
        "zh": "入睡",
        "phonetic": "",
        "emoji": "🍁",
        "syllables": [
          "fa",
          "ll",
          "asl",
          "eep"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u7-father",
        "unitId": "ji-g4s1-u7",
        "en": "father",
        "zh": "父亲；爸爸",
        "phonetic": "/ˈfɑːðər/",
        "emoji": "👨‍👩‍👧",
        "syllables": [
          "fath",
          "er"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u7-find",
        "unitId": "ji-g4s1-u7",
        "en": "find",
        "zh": "找到；发现",
        "phonetic": "/faɪnd/",
        "emoji": "🎭",
        "syllables": [
          "fi",
          "nd"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s1-u7-for",
        "unitId": "ji-g4s1-u7",
        "en": "for",
        "zh": "为了；给",
        "phonetic": "/fər/",
        "emoji": "🎭",
        "syllables": [
          "f",
          "or"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s1-u7-get",
        "unitId": "ji-g4s1-u7",
        "en": "get",
        "zh": "生殖；幼兽",
        "phonetic": "/ɡet/",
        "emoji": "🎭",
        "syllables": [
          "g",
          "et"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g4s1-u7-get-up",
        "unitId": "ji-g4s1-u7",
        "en": "get up",
        "zh": "起床；起身",
        "phonetic": "/ɡet ʌp/",
        "emoji": "🎭",
        "syllables": [
          "get",
          "up"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g4s1-u7-go-home",
        "unitId": "ji-g4s1-u7",
        "en": "go home",
        "zh": "回家；死",
        "phonetic": "",
        "emoji": "🏃",
        "syllables": [
          "go",
          "ho",
          "me"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s1-u7-go-off",
        "unitId": "ji-g4s1-u7",
        "en": "go off",
        "zh": "进行得；冒出",
        "phonetic": "",
        "emoji": "🏃",
        "syllables": [
          "go",
          "off"
        ],
        "tricky": "oo"
      },
      {
        "id": "ji-g4s1-u7-go-to-bed",
        "unitId": "ji-g4s1-u7",
        "en": "go to bed",
        "zh": "睡；同床",
        "phonetic": "",
        "emoji": "🏃",
        "syllables": [
          "go",
          "to",
          "bed"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s1-u7-good-night",
        "unitId": "ji-g4s1-u7",
        "en": "Good night.",
        "zh": "连夜；告辞",
        "phonetic": "",
        "emoji": "🌙",
        "syllables": [
          "Go",
          "od",
          "night."
        ],
        "tricky": "oo"
      },
      {
        "id": "ji-g4s1-u7-hang",
        "unitId": "ji-g4s1-u7",
        "en": "hang",
        "zh": "悬挂；暂停",
        "phonetic": "/hæŋ/",
        "emoji": "🎭",
        "syllables": [
          "ha",
          "ng"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u7-heavy",
        "unitId": "ji-g4s1-u7",
        "en": "heavy",
        "zh": "重物；严肃角色",
        "phonetic": "/ˈhevi/",
        "emoji": "🎭",
        "syllables": [
          "hea",
          "vy"
        ],
        "tricky": "ea"
      },
      {
        "id": "ji-g4s1-u7-her",
        "unitId": "ji-g4s1-u7",
        "en": "her",
        "zh": "她的",
        "phonetic": "/hər/",
        "emoji": "🎭",
        "syllables": [
          "h",
          "er"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g4s1-u7-here-it-is",
        "unitId": "ji-g4s1-u7",
        "en": "Here it is.",
        "zh": "这就是那件东西",
        "phonetic": "",
        "emoji": "🎭",
        "syllables": [
          "He",
          "re",
          "it",
          "is."
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g4s1-u7-him",
        "unitId": "ji-g4s1-u7",
        "en": "him",
        "zh": "他",
        "phonetic": "/hɪm/",
        "emoji": "🎭",
        "syllables": [
          "h",
          "im"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s1-u7-home",
        "unitId": "ji-g4s1-u7",
        "en": "home",
        "zh": "家；住宅",
        "phonetic": "/hoʊm/",
        "emoji": "🎭",
        "syllables": [
          "ho",
          "me"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s1-u7-know",
        "unitId": "ji-g4s1-u7",
        "en": "know",
        "zh": "知道；认识",
        "phonetic": "/noʊ/",
        "emoji": "🎭",
        "syllables": [
          "kn",
          "ow"
        ],
        "tricky": "ow"
      },
      {
        "id": "ji-g4s1-u7-ladder",
        "unitId": "ji-g4s1-u7",
        "en": "ladder",
        "zh": "阶梯；途径",
        "phonetic": "/ˈlædər/",
        "emoji": "🎭",
        "syllables": [
          "ladd",
          "er"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u7-lamp",
        "unitId": "ji-g4s1-u7",
        "en": "lamp",
        "zh": "灯；照射器",
        "phonetic": "/læmp/",
        "emoji": "🎭",
        "syllables": [
          "la",
          "mp"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u7-leave",
        "unitId": "ji-g4s1-u7",
        "en": "leave",
        "zh": "离开；留下",
        "phonetic": "/liːv/",
        "emoji": "🎭",
        "syllables": [
          "lea",
          "ve"
        ],
        "tricky": "ea"
      },
      {
        "id": "ji-g4s1-u7-live",
        "unitId": "ji-g4s1-u7",
        "en": "live",
        "zh": "居住；生活",
        "phonetic": "/lɪv/",
        "emoji": "🎭",
        "syllables": [
          "li",
          "ve"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s1-u7-make",
        "unitId": "ji-g4s1-u7",
        "en": "make",
        "zh": "使得；进行",
        "phonetic": "/meɪk/",
        "emoji": "🎭",
        "syllables": [
          "ma",
          "ke"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u7-mother",
        "unitId": "ji-g4s1-u7",
        "en": "mother",
        "zh": "母亲；大娘",
        "phonetic": "/ˈmʌðər/",
        "emoji": "👨‍👩‍👧",
        "syllables": [
          "moth",
          "er"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s1-u7-out",
        "unitId": "ji-g4s1-u7",
        "en": "out",
        "zh": "出现；在外",
        "phonetic": "/aʊt/",
        "emoji": "🎭",
        "syllables": [
          "o",
          "ut"
        ],
        "tricky": "ou"
      },
      {
        "id": "ji-g4s1-u7-people",
        "unitId": "ji-g4s1-u7",
        "en": "people",
        "zh": "人；人类",
        "phonetic": "/ˈpiːpl/",
        "emoji": "🎭",
        "syllables": [
          "peo",
          "ple"
        ],
        "tricky": "eo"
      },
      {
        "id": "ji-g4s1-u7-piece",
        "unitId": "ji-g4s1-u7",
        "en": "piece",
        "zh": "块；件",
        "phonetic": "/piːs/",
        "emoji": "🎭",
        "syllables": [
          "pie",
          "ce"
        ],
        "tricky": "ie"
      },
      {
        "id": "ji-g4s1-u7-poor",
        "unitId": "ji-g4s1-u7",
        "en": "poor",
        "zh": "贫穷的；可怜的",
        "phonetic": "/pʊr/",
        "emoji": "🎭",
        "syllables": [
          "po",
          "or"
        ],
        "tricky": "oor"
      },
      {
        "id": "ji-g4s1-u7-pot",
        "unitId": "ji-g4s1-u7",
        "en": "pot",
        "zh": "壶；盆",
        "phonetic": "/pɑːt/",
        "emoji": "🎭",
        "syllables": [
          "p",
          "ot"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s1-u7-pour",
        "unitId": "ji-g4s1-u7",
        "en": "pour",
        "zh": "倾泻；流出",
        "phonetic": "/pɔːr/",
        "emoji": "🎭",
        "syllables": [
          "po",
          "ur"
        ],
        "tricky": "our"
      },
      {
        "id": "ji-g4s1-u7-pyjamas",
        "unitId": "ji-g4s1-u7",
        "en": "pyjamas",
        "zh": "睡衣；宽长裤",
        "phonetic": "/pəˈdʒæməz/",
        "emoji": "🎭",
        "syllables": [
          "py",
          "ja",
          "mas"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u7-quiet",
        "unitId": "ji-g4s1-u7",
        "en": "quiet",
        "zh": "安静；和平",
        "phonetic": "/ˈkwaɪət/",
        "emoji": "🎭",
        "syllables": [
          "qui",
          "et"
        ],
        "tricky": "qu"
      },
      {
        "id": "ji-g4s1-u7-so",
        "unitId": "ji-g4s1-u7",
        "en": "so",
        "zh": "这么；所以",
        "phonetic": "/soʊ/",
        "emoji": "🎭",
        "syllables": [
          "so"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s1-u7-switch-on",
        "unitId": "ji-g4s1-u7",
        "en": "switch on",
        "zh": "打开；接通",
        "phonetic": "/'switʃɔn/",
        "emoji": "🎭",
        "syllables": [
          "swi",
          "tch",
          "on"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s1-u7-then",
        "unitId": "ji-g4s1-u7",
        "en": "then",
        "zh": "然后；当时",
        "phonetic": "/ðen/",
        "emoji": "🎭",
        "syllables": [
          "th",
          "en"
        ],
        "tricky": "th"
      },
      {
        "id": "ji-g4s1-u7-tie",
        "unitId": "ji-g4s1-u7",
        "en": "tie",
        "zh": "领带；平局",
        "phonetic": "/taɪ/",
        "emoji": "🎭",
        "syllables": [
          "t",
          "ie"
        ],
        "tricky": "ie"
      },
      {
        "id": "ji-g4s1-u7-to",
        "unitId": "ji-g4s1-u7",
        "en": "to",
        "zh": "向；到",
        "phonetic": "/tə/",
        "emoji": "🎭",
        "syllables": [
          "to"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s1-u7-us",
        "unitId": "ji-g4s1-u7",
        "en": "us",
        "zh": "我们",
        "phonetic": "/əs/",
        "emoji": "🎭",
        "syllables": [
          "us"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g4s1-u7-very-much",
        "unitId": "ji-g4s1-u7",
        "en": "very much",
        "zh": "非常",
        "phonetic": "/ˈveri mʌtʃ/",
        "emoji": "🎭",
        "syllables": [
          "ve",
          "ry",
          "mu",
          "ch"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g4s1-u7-wake",
        "unitId": "ji-g4s1-u7",
        "en": "wake",
        "zh": "尾迹；守夜",
        "phonetic": "/weɪk/",
        "emoji": "🎭",
        "syllables": [
          "wa",
          "ke"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u7-wake-up",
        "unitId": "ji-g4s1-u7",
        "en": "wake up",
        "zh": "醒来；叫醒",
        "phonetic": "/ˈweɪk ˌʌp/",
        "emoji": "🎭",
        "syllables": [
          "wa",
          "ke",
          "up"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s1-u7-well",
        "unitId": "ji-g4s1-u7",
        "en": "well",
        "zh": "好；健康",
        "phonetic": "/wel/",
        "emoji": "🎭",
        "syllables": [
          "we",
          "ll"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g4s1-u7-world",
        "unitId": "ji-g4s1-u7",
        "en": "world",
        "zh": "世界；领域",
        "phonetic": "/wɜːrld/",
        "emoji": "🎭",
        "syllables": [
          "wor",
          "ld"
        ],
        "tricky": "o"
      }
    ]
  },
  {
    "id": "ji-g4s2-u0",
    "edition": "joinin",
    "grade": "g4s2",
    "gradeLabel": "四年级下册",
    "unitLabel": "Starter",
    "title": "假期趣分享",
    "icon": "🧥",
    "themeColor": "#FF9F43",
    "bossSkin": "boss_dj",
    "bossName": "DJ 墨水大魔王",
    "sticker": {
      "id": "st-ji-g4s2-u0",
      "name": "分享小主播",
      "icon": "🧥",
      "desc": "攻克 Join In 四年级下册 Starter《假期趣分享》解锁"
    },
    "words": [
      {
        "id": "ji-g4s2-u0-about",
        "unitId": "ji-g4s2-u0",
        "en": "about",
        "zh": "关于；大约",
        "phonetic": "/əˈbaʊt/",
        "emoji": "🧥",
        "syllables": [
          "abo",
          "ut"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s2-u0-activity",
        "unitId": "ji-g4s2-u0",
        "en": "activity",
        "zh": "活动；行动",
        "phonetic": "/ækˈtɪvəti/",
        "emoji": "🧥",
        "syllables": [
          "act",
          "ivi",
          "ty"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s2-u0-be",
        "unitId": "ji-g4s2-u0",
        "en": "be",
        "zh": "是；有",
        "phonetic": "/bi/",
        "emoji": "🧥",
        "syllables": [
          "be"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g4s2-u0-best",
        "unitId": "ji-g4s2-u0",
        "en": "best",
        "zh": "最好的",
        "phonetic": "/best/",
        "emoji": "🧥",
        "syllables": [
          "be",
          "st"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g4s2-u0-boring",
        "unitId": "ji-g4s2-u0",
        "en": "boring",
        "zh": "钻孔；无聊的",
        "phonetic": "/ˈbɔːrɪŋ/",
        "emoji": "🧥",
        "syllables": [
          "bo",
          "ring"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s2-u0-clothes",
        "unitId": "ji-g4s2-u0",
        "en": "clothes",
        "zh": "衣服",
        "phonetic": "/kloʊðz/",
        "emoji": "🧥",
        "syllables": [
          "cl",
          "ot",
          "hes"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s2-u0-country",
        "unitId": "ji-g4s2-u0",
        "en": "country",
        "zh": "国家；乡村",
        "phonetic": "/ˈkʌntri/",
        "emoji": "🌍",
        "syllables": [
          "co",
          "un",
          "try"
        ],
        "tricky": "ou"
      },
      {
        "id": "ji-g4s2-u0-jacket",
        "unitId": "ji-g4s2-u0",
        "en": "jacket",
        "zh": "羽绒滑雪衫；西装短外套",
        "phonetic": "/ˈdʒækɪt/",
        "emoji": "👕",
        "syllables": [
          "jack",
          "et"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s2-u0-love",
        "unitId": "ji-g4s2-u0",
        "en": "love",
        "zh": "恋爱；亲爱的",
        "phonetic": "/lʌv/",
        "emoji": "🧥",
        "syllables": [
          "lo",
          "ve"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s2-u0-many",
        "unitId": "ji-g4s2-u0",
        "en": "many",
        "zh": "许多；许多人",
        "phonetic": "/ˈmeni/",
        "emoji": "🧥",
        "syllables": [
          "ma",
          "ny"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s2-u0-pig",
        "unitId": "ji-g4s2-u0",
        "en": "pig",
        "zh": "猪",
        "phonetic": "/pɪɡ/",
        "emoji": "🐷",
        "syllables": [
          "p",
          "ig"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s2-u0-place",
        "unitId": "ji-g4s2-u0",
        "en": "place",
        "zh": "地方；住所",
        "phonetic": "/pleɪs/",
        "emoji": "🧥",
        "syllables": [
          "pla",
          "ce"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s2-u0-trousers",
        "unitId": "ji-g4s2-u0",
        "en": "trousers",
        "zh": "裤子；长裤",
        "phonetic": "/ˈtraʊzərz/",
        "emoji": "👟",
        "syllables": [
          "tr",
          "ous",
          "ers"
        ],
        "tricky": "ou"
      },
      {
        "id": "ji-g4s2-u0-uniform",
        "unitId": "ji-g4s2-u0",
        "en": "uniform",
        "zh": "制服；统一的",
        "phonetic": "/ˈjuːnɪfɔːrm/",
        "emoji": "🧥",
        "syllables": [
          "un",
          "if",
          "orm"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g4s2-u0-school-uniform",
        "unitId": "ji-g4s2-u0",
        "en": "school uniform",
        "zh": "校服",
        "phonetic": "",
        "emoji": "🏫",
        "syllables": [
          "sch",
          "ool",
          "un",
          "if",
          "orm"
        ],
        "tricky": "ch"
      },
      {
        "id": "ji-g4s2-u0-weather",
        "unitId": "ji-g4s2-u0",
        "en": "weather",
        "zh": "天气；气象",
        "phonetic": "/ˈweðər/",
        "emoji": "🧥",
        "syllables": [
          "we",
          "at",
          "her"
        ],
        "tricky": "ea"
      },
      {
        "id": "ji-g4s2-u0-year",
        "unitId": "ji-g4s2-u0",
        "en": "year",
        "zh": "年",
        "phonetic": "/jɪr/",
        "emoji": "📅",
        "syllables": [
          "ye",
          "ar"
        ],
        "tricky": "ear"
      }
    ]
  },
  {
    "id": "ji-g4s2-u1",
    "edition": "joinin",
    "grade": "g4s2",
    "gradeLabel": "四年级下册",
    "unitLabel": "Unit 1",
    "title": "整点嘀嗒钟",
    "icon": "⏰",
    "themeColor": "#54A0FF",
    "bossSkin": "boss_octo",
    "bossName": "深海章鱼机甲王",
    "sticker": {
      "id": "st-ji-g4s2-u1",
      "name": "守时小卫士",
      "icon": "⏰",
      "desc": "攻克 Join In 四年级下册 Unit 1《整点嘀嗒钟》解锁"
    },
    "words": [
      {
        "id": "ji-g4s2-u1-correct",
        "unitId": "ji-g4s2-u1",
        "en": "correct",
        "zh": "正确的；恰当的",
        "phonetic": "/kəˈrekt/",
        "emoji": "⏰",
        "syllables": [
          "co",
          "rr",
          "ect"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s2-u1-er",
        "unitId": "ji-g4s2-u1",
        "en": "er",
        "zh": "呃(思考声)",
        "phonetic": "/ɜːr/",
        "emoji": "⏰",
        "syllables": [
          "er"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g4s2-u1-half",
        "unitId": "ji-g4s2-u1",
        "en": "half",
        "zh": "一半；半场",
        "phonetic": "/hæf/",
        "emoji": "⏰",
        "syllables": [
          "ha",
          "lf"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s2-u1-homework",
        "unitId": "ji-g4s2-u1",
        "en": "homework",
        "zh": "家庭作业；课外作业",
        "phonetic": "/ˈhoʊmwɜːrk/",
        "emoji": "🏫",
        "syllables": [
          "ho",
          "me",
          "work"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s2-u1-midnight",
        "unitId": "ji-g4s2-u1",
        "en": "midnight",
        "zh": "午夜",
        "phonetic": "/ˈmɪdnaɪt/",
        "emoji": "🌙",
        "syllables": [
          "mi",
          "dni",
          "ght"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s2-u1-minute",
        "unitId": "ji-g4s2-u1",
        "en": "minute",
        "zh": "分钟",
        "phonetic": "/ˈmɪnɪt/",
        "emoji": "⏰",
        "syllables": [
          "mi",
          "nu",
          "te"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s2-u1-o-clock",
        "unitId": "ji-g4s2-u1",
        "en": "o'clock",
        "zh": "…点钟",
        "phonetic": "",
        "emoji": "⏰",
        "syllables": [
          "o'clock"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s2-u1-slow",
        "unitId": "ji-g4s2-u1",
        "en": "slow",
        "zh": "慢的",
        "phonetic": "/sloʊ/",
        "emoji": "⏰",
        "syllables": [
          "sl",
          "ow"
        ],
        "tricky": "ow"
      },
      {
        "id": "ji-g4s2-u1-strike",
        "unitId": "ji-g4s2-u1",
        "en": "strike",
        "zh": "罢工；打击",
        "phonetic": "/straɪk/",
        "emoji": "⏰",
        "syllables": [
          "stri",
          "ke"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s2-u1-tick-tock",
        "unitId": "ji-g4s2-u1",
        "en": "tick tock",
        "zh": "滴答的",
        "phonetic": "",
        "emoji": "⏰",
        "syllables": [
          "ti",
          "ck",
          "to",
          "ck"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s2-u1-watch",
        "unitId": "ji-g4s2-u1",
        "en": "watch",
        "zh": "手表；观看",
        "phonetic": "/wɑːtʃ/",
        "emoji": "⏰",
        "syllables": [
          "wat",
          "ch"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s2-u1-what-time-is-it",
        "unitId": "ji-g4s2-u1",
        "en": "What time is it?",
        "zh": "现在几点了？",
        "phonetic": "",
        "emoji": "⏰",
        "syllables": [
          "Wh",
          "at",
          "ti",
          "me",
          "is",
          "it?"
        ],
        "tricky": "Wh"
      }
    ]
  },
  {
    "id": "ji-g4s2-u2",
    "edition": "joinin",
    "grade": "g4s2",
    "gradeLabel": "四年级下册",
    "unitLabel": "Unit 2",
    "title": "蔬菜鲜果篮",
    "icon": "🍇",
    "themeColor": "#10AC84",
    "bossSkin": "boss_dino",
    "bossName": "积木暴龙霸王",
    "sticker": {
      "id": "st-ji-g4s2-u2",
      "name": "营养小顾问",
      "icon": "🍇",
      "desc": "攻克 Join In 四年级下册 Unit 2《蔬菜鲜果篮》解锁"
    },
    "words": [
      {
        "id": "ji-g4s2-u2-american-football",
        "unitId": "ji-g4s2-u2",
        "en": "American football",
        "zh": "美式橄榄球",
        "phonetic": "",
        "emoji": "⚽",
        "syllables": [
          "Ame",
          "ri",
          "can",
          "fo",
          "otb",
          "all"
        ],
        "tricky": "A"
      },
      {
        "id": "ji-g4s2-u2-chinese",
        "unitId": "ji-g4s2-u2",
        "en": "Chinese",
        "zh": "中国的；中文",
        "phonetic": "/ˌtʃaɪˈniːz/",
        "emoji": "🍇",
        "syllables": [
          "Chi",
          "ne",
          "se"
        ],
        "tricky": "Ch"
      },
      {
        "id": "ji-g4s2-u2-chinese-leaves",
        "unitId": "ji-g4s2-u2",
        "en": "Chinese leaves",
        "zh": "大白菜",
        "phonetic": "",
        "emoji": "🥗",
        "syllables": [
          "Chi",
          "ne",
          "se",
          "lea",
          "ves"
        ],
        "tricky": "Ch"
      },
      {
        "id": "ji-g4s2-u2-classmate",
        "unitId": "ji-g4s2-u2",
        "en": "classmate",
        "zh": "同班同学",
        "phonetic": "/ˈklæsmeɪt/",
        "emoji": "🍇",
        "syllables": [
          "class",
          "ma",
          "te"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s2-u2-cucumber",
        "unitId": "ji-g4s2-u2",
        "en": "cucumber",
        "zh": "黄瓜；胡瓜",
        "phonetic": "/ˈkjuːkʌmbər/",
        "emoji": "🥗",
        "syllables": [
          "cu",
          "cumb",
          "er"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g4s2-u2-family-name",
        "unitId": "ji-g4s2-u2",
        "en": "family name",
        "zh": "姓氏",
        "phonetic": "/ˈfæməli neɪm/",
        "emoji": "👨‍👩‍👧",
        "syllables": [
          "fa",
          "mi",
          "ly",
          "na",
          "me"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s2-u2-fruit",
        "unitId": "ji-g4s2-u2",
        "en": "fruit",
        "zh": "水果；产物",
        "phonetic": "/fruːt/",
        "emoji": "🍇",
        "syllables": [
          "fru",
          "it"
        ],
        "tricky": "ui"
      },
      {
        "id": "ji-g4s2-u2-grape",
        "unitId": "ji-g4s2-u2",
        "en": "grape",
        "zh": "葡萄；葡萄酒",
        "phonetic": "/ɡreɪp/",
        "emoji": "🍇",
        "syllables": [
          "gra",
          "pe"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s2-u2-group",
        "unitId": "ji-g4s2-u2",
        "en": "group",
        "zh": "组；团体",
        "phonetic": "/ɡruːp/",
        "emoji": "🍇",
        "syllables": [
          "gro",
          "up"
        ],
        "tricky": "ou"
      },
      {
        "id": "ji-g4s2-u2-hmm",
        "unitId": "ji-g4s2-u2",
        "en": "hmm",
        "zh": "隐马尔可夫模型",
        "phonetic": "/m/",
        "emoji": "🍇",
        "syllables": [
          "h",
          "mm"
        ],
        "tricky": "mm"
      },
      {
        "id": "ji-g4s2-u2-hour",
        "unitId": "ji-g4s2-u2",
        "en": "hour",
        "zh": "小时；钟头",
        "phonetic": "/ˈaʊər/",
        "emoji": "🍇",
        "syllables": [
          "ho",
          "ur"
        ],
        "tricky": "our"
      },
      {
        "id": "ji-g4s2-u2-l-a-lakers",
        "unitId": "ji-g4s2-u2",
        "en": "L. A. Lakers",
        "zh": "洛杉矶湖人队",
        "phonetic": "",
        "emoji": "🍇",
        "syllables": [
          "L.",
          "A.",
          "La",
          "kers"
        ],
        "tricky": "A"
      },
      {
        "id": "ji-g4s2-u2-later",
        "unitId": "ji-g4s2-u2",
        "en": "later",
        "zh": "后来；稍后",
        "phonetic": "/ˈleɪtər/",
        "emoji": "🍇",
        "syllables": [
          "la",
          "ter"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s2-u2-maths",
        "unitId": "ji-g4s2-u2",
        "en": "maths",
        "zh": "数学",
        "phonetic": "/mæθs/",
        "emoji": "🍇",
        "syllables": [
          "mat",
          "hs"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s2-u2-message",
        "unitId": "ji-g4s2-u2",
        "en": "message",
        "zh": "消息；差使",
        "phonetic": "/ˈmesɪdʒ/",
        "emoji": "🍇",
        "syllables": [
          "mess",
          "a",
          "ge"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g4s2-u2-music",
        "unitId": "ji-g4s2-u2",
        "en": "music",
        "zh": "音乐；乐曲",
        "phonetic": "/ˈmjuːzɪk/",
        "emoji": "🎵",
        "syllables": [
          "mu",
          "sic"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g4s2-u2-over",
        "unitId": "ji-g4s2-u2",
        "en": "over",
        "zh": "结束；越过",
        "phonetic": "/ˈoʊvər/",
        "emoji": "🍇",
        "syllables": [
          "ov",
          "er"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s2-u2-pe",
        "unitId": "ji-g4s2-u2",
        "en": "PE",
        "zh": "体育课；体能训练",
        "phonetic": "/peɪ/",
        "emoji": "🍇",
        "syllables": [
          "PE"
        ],
        "tricky": "E"
      },
      {
        "id": "ji-g4s2-u2-physical-education",
        "unitId": "ji-g4s2-u2",
        "en": "physical education",
        "zh": "〔体〕体育教学",
        "phonetic": "/ˌfɪzɪkl edʒuˈkeɪʃn/",
        "emoji": "🍇",
        "syllables": [
          "phy",
          "si",
          "cal",
          "edu",
          "ca",
          "tion"
        ],
        "tricky": "ph"
      },
      {
        "id": "ji-g4s2-u2-pear",
        "unitId": "ji-g4s2-u2",
        "en": "pear",
        "zh": "梨树；梨子",
        "phonetic": "/per/",
        "emoji": "🍐",
        "syllables": [
          "pe",
          "ar"
        ],
        "tricky": "ear"
      },
      {
        "id": "ji-g4s2-u2-pepper",
        "unitId": "ji-g4s2-u2",
        "en": "pepper",
        "zh": "胡椒；辣椒",
        "phonetic": "/ˈpepər/",
        "emoji": "🍇",
        "syllables": [
          "pepp",
          "er"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g4s2-u2-pineapple",
        "unitId": "ji-g4s2-u2",
        "en": "pineapple",
        "zh": "菠萝；凤梨",
        "phonetic": "/ˈpaɪnæpl/",
        "emoji": "🍇",
        "syllables": [
          "pi",
          "neapp",
          "le"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s2-u2-potato",
        "unitId": "ji-g4s2-u2",
        "en": "potato",
        "zh": "土豆；马铃薯",
        "phonetic": "/pəˈteɪtoʊ/",
        "emoji": "🥔",
        "syllables": [
          "po",
          "ta",
          "to"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s2-u2-rat",
        "unitId": "ji-g4s2-u2",
        "en": "rat",
        "zh": "鼠；捕鼠",
        "phonetic": "/ræt/",
        "emoji": "🍇",
        "syllables": [
          "r",
          "at"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s2-u2-science",
        "unitId": "ji-g4s2-u2",
        "en": "science",
        "zh": "科学",
        "phonetic": "/ˈsaɪəns/",
        "emoji": "🤖",
        "syllables": [
          "sc",
          "ie",
          "nce"
        ],
        "tricky": "ie"
      },
      {
        "id": "ji-g4s2-u2-silly",
        "unitId": "ji-g4s2-u2",
        "en": "silly",
        "zh": "傻瓜；愚蠢的",
        "phonetic": "/ˈsɪli/",
        "emoji": "🍇",
        "syllables": [
          "sil",
          "ly"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s2-u2-so-what",
        "unitId": "ji-g4s2-u2",
        "en": "So what?",
        "zh": "那又怎样？",
        "phonetic": "",
        "emoji": "🍇",
        "syllables": [
          "So",
          "what?"
        ],
        "tricky": "ow"
      },
      {
        "id": "ji-g4s2-u2-spider",
        "unitId": "ji-g4s2-u2",
        "en": "spider",
        "zh": "蜘蛛；设圈套者",
        "phonetic": "/ˈspaɪdər/",
        "emoji": "🍇",
        "syllables": [
          "spi",
          "der"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s2-u2-subject",
        "unitId": "ji-g4s2-u2",
        "en": "subject",
        "zh": "主题；科目",
        "phonetic": "/ˈsʌbdʒɪkt/",
        "emoji": "🍇",
        "syllables": [
          "su",
          "bj",
          "ect"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g4s2-u2-tall",
        "unitId": "ji-g4s2-u2",
        "en": "tall",
        "zh": "高的；长的",
        "phonetic": "/tɔːl/",
        "emoji": "🍇",
        "syllables": [
          "ta",
          "ll"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s2-u2-team",
        "unitId": "ji-g4s2-u2",
        "en": "team",
        "zh": "队；组",
        "phonetic": "/tiːm/",
        "emoji": "🍇",
        "syllables": [
          "te",
          "am"
        ],
        "tricky": "ea"
      },
      {
        "id": "ji-g4s2-u2-together",
        "unitId": "ji-g4s2-u2",
        "en": "together",
        "zh": "新潮的；情绪稳定的",
        "phonetic": "/təˈɡeðər/",
        "emoji": "🍇",
        "syllables": [
          "to",
          "geth",
          "er"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s2-u2-tomato",
        "unitId": "ji-g4s2-u2",
        "en": "tomato",
        "zh": "番茄；西红柿",
        "phonetic": "/təˈmeɪtoʊ/",
        "emoji": "🍅",
        "syllables": [
          "to",
          "ma",
          "to"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s2-u2-what-s-the-matter",
        "unitId": "ji-g4s2-u2",
        "en": "What's the matter?",
        "zh": "怎么啦？",
        "phonetic": "",
        "emoji": "🍇",
        "syllables": [
          "What's",
          "the",
          "matter?"
        ],
        "tricky": "Wh"
      }
    ]
  },
  {
    "id": "ji-g4s2-u3",
    "edition": "joinin",
    "grade": "g4s2",
    "gradeLabel": "四年级下册",
    "unitLabel": "Unit 3",
    "title": "非洲大草原",
    "icon": "🐊",
    "themeColor": "#FF6B6B",
    "bossSkin": "boss_dj",
    "bossName": "DJ 墨水大魔王",
    "sticker": {
      "id": "st-ji-g4s2-u3",
      "name": "草原观察员",
      "icon": "🐊",
      "desc": "攻克 Join In 四年级下册 Unit 3《非洲大草原》解锁"
    },
    "words": [
      {
        "id": "ji-g4s2-u3-a-lot",
        "unitId": "ji-g4s2-u3",
        "en": "a lot",
        "zh": "非常；许多",
        "phonetic": "",
        "emoji": "🐊",
        "syllables": [
          "a",
          "lot"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s2-u3-africa",
        "unitId": "ji-g4s2-u3",
        "en": "Africa",
        "zh": "非洲",
        "phonetic": "/ˈæfrɪkə/",
        "emoji": "🐊",
        "syllables": [
          "Afr",
          "i",
          "ca"
        ],
        "tricky": "A"
      },
      {
        "id": "ji-g4s2-u3-basket",
        "unitId": "ji-g4s2-u3",
        "en": "basket",
        "zh": "篮子；得分",
        "phonetic": "/ˈbæskɪt/",
        "emoji": "🐊",
        "syllables": [
          "bask",
          "et"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s2-u3-better",
        "unitId": "ji-g4s2-u3",
        "en": "better",
        "zh": "长辈；较好者",
        "phonetic": "/ˈbetər/",
        "emoji": "🐊",
        "syllables": [
          "bett",
          "er"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g4s2-u3-chance",
        "unitId": "ji-g4s2-u3",
        "en": "chance",
        "zh": "机会；际遇",
        "phonetic": "/tʃæns/",
        "emoji": "🐊",
        "syllables": [
          "cha",
          "nce"
        ],
        "tricky": "ch"
      },
      {
        "id": "ji-g4s2-u3-clever",
        "unitId": "ji-g4s2-u3",
        "en": "clever",
        "zh": "聪明的；机灵的",
        "phonetic": "/ˈklevər/",
        "emoji": "🐊",
        "syllables": [
          "cle",
          "ver"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g4s2-u3-crocodile",
        "unitId": "ji-g4s2-u3",
        "en": "crocodile",
        "zh": "鳄鱼",
        "phonetic": "/ˈkrɑːkədaɪl/",
        "emoji": "🐊",
        "syllables": [
          "cro",
          "co",
          "dile"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s2-u3-drink",
        "unitId": "ji-g4s2-u3",
        "en": "drink",
        "zh": "酒；饮料",
        "phonetic": "/drɪŋk/",
        "emoji": "🧃",
        "syllables": [
          "dri",
          "nk"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s2-u3-fast",
        "unitId": "ji-g4s2-u3",
        "en": "fast",
        "zh": "斋戒；绝食",
        "phonetic": "/fæst/",
        "emoji": "🐊",
        "syllables": [
          "fa",
          "st"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s2-u3-fat",
        "unitId": "ji-g4s2-u3",
        "en": "fat",
        "zh": "脂肪；肥肉",
        "phonetic": "/fæt/",
        "emoji": "🐊",
        "syllables": [
          "f",
          "at"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s2-u3-for",
        "unitId": "ji-g4s2-u3",
        "en": "for",
        "zh": "为了；给",
        "phonetic": "/fər/",
        "emoji": "🐊",
        "syllables": [
          "f",
          "or"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s2-u3-fox",
        "unitId": "ji-g4s2-u3",
        "en": "fox",
        "zh": "狐狸；狡猾的人",
        "phonetic": "/fɑːks/",
        "emoji": "🐊",
        "syllables": [
          "f",
          "ox"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s2-u3-give",
        "unitId": "ji-g4s2-u3",
        "en": "give",
        "zh": "弹性；弯曲",
        "phonetic": "/ɡɪv/",
        "emoji": "🐊",
        "syllables": [
          "gi",
          "ve"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s2-u3-here-we-go",
        "unitId": "ji-g4s2-u3",
        "en": "Here we go!",
        "zh": "我们开始吧！",
        "phonetic": "",
        "emoji": "🏃",
        "syllables": [
          "He",
          "re",
          "we",
          "go!"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g4s2-u3-hippo",
        "unitId": "ji-g4s2-u3",
        "en": "hippo",
        "zh": "河马；吐根",
        "phonetic": "/ˈhɪpoʊ/",
        "emoji": "🐊",
        "syllables": [
          "hip",
          "po"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s2-u3-isn-t",
        "unitId": "ji-g4s2-u3",
        "en": "isn't",
        "zh": "不是",
        "phonetic": "",
        "emoji": "🐊",
        "syllables": [
          "isn't"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s2-u3-is-not",
        "unitId": "ji-g4s2-u3",
        "en": "is not",
        "zh": "不是",
        "phonetic": "",
        "emoji": "🐊",
        "syllables": [
          "is",
          "not"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s2-u3-its",
        "unitId": "ji-g4s2-u3",
        "en": "its",
        "zh": "它的",
        "phonetic": "/ɪts/",
        "emoji": "🐊",
        "syllables": [
          "i",
          "ts"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s2-u3-lion",
        "unitId": "ji-g4s2-u3",
        "en": "lion",
        "zh": "狮子；名人",
        "phonetic": "/ˈlaɪən/",
        "emoji": "🐊",
        "syllables": [
          "li",
          "on"
        ],
        "tricky": "io"
      },
      {
        "id": "ji-g4s2-u3-more",
        "unitId": "ji-g4s2-u3",
        "en": "more",
        "zh": "更多的",
        "phonetic": "/mɔːr/",
        "emoji": "🐊",
        "syllables": [
          "mo",
          "re"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s2-u3-much",
        "unitId": "ji-g4s2-u3",
        "en": "much",
        "zh": "非常；很",
        "phonetic": "/mʌtʃ/",
        "emoji": "🐊",
        "syllables": [
          "mu",
          "ch"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g4s2-u3-sheep",
        "unitId": "ji-g4s2-u3",
        "en": "sheep",
        "zh": "羊；绵羊",
        "phonetic": "/ʃiːp/",
        "emoji": "🐑",
        "syllables": [
          "she",
          "ep"
        ],
        "tricky": "sh"
      },
      {
        "id": "ji-g4s2-u3-teach",
        "unitId": "ji-g4s2-u3",
        "en": "teach",
        "zh": "教；教授",
        "phonetic": "/tiːtʃ/",
        "emoji": "🐊",
        "syllables": [
          "tea",
          "ch"
        ],
        "tricky": "ea"
      },
      {
        "id": "ji-g4s2-u3-then",
        "unitId": "ji-g4s2-u3",
        "en": "then",
        "zh": "然后；当时",
        "phonetic": "/ðen/",
        "emoji": "🐊",
        "syllables": [
          "th",
          "en"
        ],
        "tricky": "th"
      },
      {
        "id": "ji-g4s2-u3-walk",
        "unitId": "ji-g4s2-u3",
        "en": "walk",
        "zh": "步行；走",
        "phonetic": "/wɔːk/",
        "emoji": "🏃",
        "syllables": [
          "wa",
          "lk"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s2-u3-wolf",
        "unitId": "ji-g4s2-u3",
        "en": "wolf",
        "zh": "狼；色狼",
        "phonetic": "/wʊlf/",
        "emoji": "🐊",
        "syllables": [
          "wo",
          "lf"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s2-u3-wolfie",
        "unitId": "ji-g4s2-u3",
        "en": "wolfie",
        "zh": "沃菲；沃菲狼",
        "phonetic": "",
        "emoji": "🐊",
        "syllables": [
          "wolf",
          "ie"
        ],
        "tricky": "o"
      }
    ]
  },
  {
    "id": "ji-g4s2-u4",
    "edition": "joinin",
    "grade": "g4s2",
    "gradeLabel": "四年级下册",
    "unitLabel": "Unit 4",
    "title": "小房间寻宝",
    "icon": "🪞",
    "themeColor": "#A55EEA",
    "bossSkin": "boss_octo",
    "bossName": "深海章鱼机甲王",
    "sticker": {
      "id": "st-ji-g4s2-u4",
      "name": "寻宝小侦探",
      "icon": "🪞",
      "desc": "攻克 Join In 四年级下册 Unit 4《小房间寻宝》解锁"
    },
    "words": [
      {
        "id": "ji-g4s2-u4-bee",
        "unitId": "ji-g4s2-u4",
        "en": "bee",
        "zh": "蜜蜂；蜂",
        "phonetic": "/biː/",
        "emoji": "🐝",
        "syllables": [
          "b",
          "ee"
        ],
        "tricky": "ee"
      },
      {
        "id": "ji-g4s2-u4-gold",
        "unitId": "ji-g4s2-u4",
        "en": "gold",
        "zh": "金子；金色",
        "phonetic": "/ɡoʊld/",
        "emoji": "🟨",
        "syllables": [
          "go",
          "ld"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s2-u4-mirror",
        "unitId": "ji-g4s2-u4",
        "en": "mirror",
        "zh": "镜子",
        "phonetic": "/ˈmɪrər/",
        "emoji": "🛋️",
        "syllables": [
          "mirr",
          "or"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s2-u4-not",
        "unitId": "ji-g4s2-u4",
        "en": "not",
        "zh": "不；没有",
        "phonetic": "/nɑːt/",
        "emoji": "🪞",
        "syllables": [
          "n",
          "ot"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s2-u4-of-course",
        "unitId": "ji-g4s2-u4",
        "en": "of course",
        "zh": "当然",
        "phonetic": "",
        "emoji": "🪞",
        "syllables": [
          "of",
          "cou",
          "rse"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s2-u4-old",
        "unitId": "ji-g4s2-u4",
        "en": "old",
        "zh": "老的；旧的",
        "phonetic": "/oʊld/",
        "emoji": "🪞",
        "syllables": [
          "o",
          "ld"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s2-u4-sofa",
        "unitId": "ji-g4s2-u4",
        "en": "sofa",
        "zh": "沙发",
        "phonetic": "/ˈsoʊfə/",
        "emoji": "🛋️",
        "syllables": [
          "so",
          "fa"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s2-u4-wardrobe",
        "unitId": "ji-g4s2-u4",
        "en": "wardrobe",
        "zh": "衣柜",
        "phonetic": "/ˈwɔːrdroʊb/",
        "emoji": "🛋️",
        "syllables": [
          "ward",
          "ro",
          "be"
        ],
        "tricky": "a"
      }
    ]
  },
  {
    "id": "ji-g4s2-u5",
    "edition": "joinin",
    "grade": "g4s2",
    "gradeLabel": "四年级下册",
    "unitLabel": "Unit 5",
    "title": "宠物嘉年华",
    "icon": "🐶",
    "themeColor": "#00D2D3",
    "bossSkin": "boss_dino",
    "bossName": "积木暴龙霸王",
    "sticker": {
      "id": "st-ji-g4s2-u5",
      "name": "萌宠训练师",
      "icon": "🐶",
      "desc": "攻克 Join In 四年级下册 Unit 5《宠物嘉年华》解锁"
    },
    "words": [
      {
        "id": "ji-g4s2-u5-blouse",
        "unitId": "ji-g4s2-u5",
        "en": "blouse",
        "zh": "女式衬衫",
        "phonetic": "/blaʊs/",
        "emoji": "👕",
        "syllables": [
          "blou",
          "se"
        ],
        "tricky": "ou"
      },
      {
        "id": "ji-g4s2-u5-chain",
        "unitId": "ji-g4s2-u5",
        "en": "chain",
        "zh": "链条",
        "phonetic": "/tʃeɪn/",
        "emoji": "🐶",
        "syllables": [
          "cha",
          "in"
        ],
        "tricky": "ch"
      },
      {
        "id": "ji-g4s2-u5-chant",
        "unitId": "ji-g4s2-u5",
        "en": "chant",
        "zh": "歌谣；吟唱",
        "phonetic": "/tʃænt/",
        "emoji": "🐶",
        "syllables": [
          "cha",
          "nt"
        ],
        "tricky": "ch"
      },
      {
        "id": "ji-g4s2-u5-doggie",
        "unitId": "ji-g4s2-u5",
        "en": "doggie",
        "zh": "小狗狗",
        "phonetic": "/'dɔɡi/",
        "emoji": "🐶",
        "syllables": [
          "dogg",
          "ie"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s2-u5-go-away",
        "unitId": "ji-g4s2-u5",
        "en": "go away",
        "zh": "走开",
        "phonetic": "",
        "emoji": "🏃",
        "syllables": [
          "go",
          "aw",
          "ay"
        ],
        "tricky": "oa"
      },
      {
        "id": "ji-g4s2-u5-lesson",
        "unitId": "ji-g4s2-u5",
        "en": "lesson",
        "zh": "课；功课",
        "phonetic": "/ˈlesn/",
        "emoji": "🏫",
        "syllables": [
          "less",
          "on"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g4s2-u5-life",
        "unitId": "ji-g4s2-u5",
        "en": "life",
        "zh": "生活；生存",
        "phonetic": "/laɪf/",
        "emoji": "🐶",
        "syllables": [
          "li",
          "fe"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s2-u5-man",
        "unitId": "ji-g4s2-u5",
        "en": "man",
        "zh": "男人；人",
        "phonetic": "/mæn/",
        "emoji": "🐶",
        "syllables": [
          "m",
          "an"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s2-u5-next",
        "unitId": "ji-g4s2-u5",
        "en": "next",
        "zh": "然后；下次",
        "phonetic": "/nekst/",
        "emoji": "🐶",
        "syllables": [
          "ne",
          "xt"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g4s2-u5-on",
        "unitId": "ji-g4s2-u5",
        "en": "on",
        "zh": "在……上",
        "phonetic": "/ɑːn/",
        "emoji": "🐶",
        "syllables": [
          "on"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s2-u5-rome",
        "unitId": "ji-g4s2-u5",
        "en": "Rome",
        "zh": "罗马",
        "phonetic": "/roʊm/",
        "emoji": "🐶",
        "syllables": [
          "Ro",
          "me"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s2-u5-story",
        "unitId": "ji-g4s2-u5",
        "en": "story",
        "zh": "故事；小说",
        "phonetic": "/ˈstɔːri/",
        "emoji": "🐶",
        "syllables": [
          "sto",
          "ry"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s2-u5-study",
        "unitId": "ji-g4s2-u5",
        "en": "study",
        "zh": "书房；学习",
        "phonetic": "/ˈstʌdi/",
        "emoji": "🐶",
        "syllables": [
          "stu",
          "dy"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g4s2-u5-them",
        "unitId": "ji-g4s2-u5",
        "en": "them",
        "zh": "他们；它们",
        "phonetic": "/ðəm/",
        "emoji": "🐶",
        "syllables": [
          "th",
          "em"
        ],
        "tricky": "th"
      },
      {
        "id": "ji-g4s2-u5-way",
        "unitId": "ji-g4s2-u5",
        "en": "way",
        "zh": "方法；道路",
        "phonetic": "/weɪ/",
        "emoji": "🐶",
        "syllables": [
          "w",
          "ay"
        ],
        "tricky": "ay"
      },
      {
        "id": "ji-g4s2-u5-who",
        "unitId": "ji-g4s2-u5",
        "en": "who",
        "zh": "谁；什么人",
        "phonetic": "/huː/",
        "emoji": "🐶",
        "syllables": [
          "w",
          "ho"
        ],
        "tricky": "wh"
      },
      {
        "id": "ji-g4s2-u5-who-s",
        "unitId": "ji-g4s2-u5",
        "en": "who's",
        "zh": "谁是",
        "phonetic": "",
        "emoji": "🐶",
        "syllables": [
          "who's"
        ],
        "tricky": "wh"
      },
      {
        "id": "ji-g4s2-u5-who-is",
        "unitId": "ji-g4s2-u5",
        "en": "who is",
        "zh": "谁是；是谁",
        "phonetic": "",
        "emoji": "🐶",
        "syllables": [
          "who",
          "is"
        ],
        "tricky": "wh"
      },
      {
        "id": "ji-g4s2-u5-yours",
        "unitId": "ji-g4s2-u5",
        "en": "yours",
        "zh": "你的；你们的",
        "phonetic": "/jərz/",
        "emoji": "🐶",
        "syllables": [
          "you",
          "rs"
        ],
        "tricky": "our"
      }
    ]
  },
  {
    "id": "ji-g4s2-u6",
    "edition": "joinin",
    "grade": "g4s2",
    "gradeLabel": "四年级下册",
    "unitLabel": "Unit 6",
    "title": "梦幻海岛梦",
    "icon": "🛌",
    "themeColor": "#FF9FF3",
    "bossSkin": "boss_dj",
    "bossName": "DJ 墨水大魔王",
    "sticker": {
      "id": "st-ji-g4s2-u6",
      "name": "美梦小精灵",
      "icon": "🛌",
      "desc": "攻克 Join In 四年级下册 Unit 6《梦幻海岛梦》解锁"
    },
    "words": [
      {
        "id": "ji-g4s2-u6-asleep",
        "unitId": "ji-g4s2-u6",
        "en": "asleep",
        "zh": "睡着的；麻木的",
        "phonetic": "/əˈsliːp/",
        "emoji": "🛋️",
        "syllables": [
          "asl",
          "eep"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s2-u6-aunt",
        "unitId": "ji-g4s2-u6",
        "en": "aunt",
        "zh": "阿姨；姑姑",
        "phonetic": "/ænt/",
        "emoji": "👨‍👩‍👧",
        "syllables": [
          "au",
          "nt"
        ],
        "tricky": "au"
      },
      {
        "id": "ji-g4s2-u6-bath",
        "unitId": "ji-g4s2-u6",
        "en": "bath",
        "zh": "沐浴；浴室",
        "phonetic": "/bæθ/",
        "emoji": "🛌",
        "syllables": [
          "ba",
          "th"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s2-u6-bathroom",
        "unitId": "ji-g4s2-u6",
        "en": "bathroom",
        "zh": "浴室；厕所",
        "phonetic": "/ˈbæθruːm/",
        "emoji": "🛋️",
        "syllables": [
          "ba",
          "thr",
          "oom"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g4s2-u6-bedroom",
        "unitId": "ji-g4s2-u6",
        "en": "bedroom",
        "zh": "卧室",
        "phonetic": "/ˈbedruːm/",
        "emoji": "🛋️",
        "syllables": [
          "be",
          "dr",
          "oom"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g4s2-u6-bright",
        "unitId": "ji-g4s2-u6",
        "en": "bright",
        "zh": "车头灯光；明亮的",
        "phonetic": "/braɪt/",
        "emoji": "🛌",
        "syllables": [
          "bri",
          "ght"
        ],
        "tricky": "igh"
      },
      {
        "id": "ji-g4s2-u6-dish",
        "unitId": "ji-g4s2-u6",
        "en": "dish",
        "zh": "盘子；菜肴",
        "phonetic": "/dɪʃ/",
        "emoji": "🛌",
        "syllables": [
          "di",
          "sh"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s2-u6-hawaii",
        "unitId": "ji-g4s2-u6",
        "en": "Hawaii",
        "zh": "夏威夷",
        "phonetic": "/həˈwaɪi/",
        "emoji": "🛌",
        "syllables": [
          "Ha",
          "waii"
        ],
        "tricky": "aw"
      },
      {
        "id": "ji-g4s2-u6-holiday",
        "unitId": "ji-g4s2-u6",
        "en": "holiday",
        "zh": "假日；节日",
        "phonetic": "/ˈhɑːlədeɪ/",
        "emoji": "🎉",
        "syllables": [
          "ho",
          "li",
          "day"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s2-u6-on-holiday",
        "unitId": "ji-g4s2-u6",
        "en": "on holiday",
        "zh": "在休假中",
        "phonetic": "",
        "emoji": "🎉",
        "syllables": [
          "on",
          "ho",
          "li",
          "day"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s2-u6-home",
        "unitId": "ji-g4s2-u6",
        "en": "home",
        "zh": "家；住宅",
        "phonetic": "/hoʊm/",
        "emoji": "🛌",
        "syllables": [
          "ho",
          "me"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s2-u6-kitchen",
        "unitId": "ji-g4s2-u6",
        "en": "kitchen",
        "zh": "厨房；炊具",
        "phonetic": "/ˈkɪtʃɪn/",
        "emoji": "🍳",
        "syllables": [
          "ki",
          "tc",
          "hen"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s2-u6-knock",
        "unitId": "ji-g4s2-u6",
        "en": "knock",
        "zh": "敲；打",
        "phonetic": "/nɑːk/",
        "emoji": "🛌",
        "syllables": [
          "kno",
          "ck"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s2-u6-living-room",
        "unitId": "ji-g4s2-u6",
        "en": "living room",
        "zh": "客厅；起居室",
        "phonetic": "/ˈlɪvɪŋ ruːm/",
        "emoji": "🛌",
        "syllables": [
          "li",
          "ving",
          "ro",
          "om"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s2-u6-monster",
        "unitId": "ji-g4s2-u6",
        "en": "monster",
        "zh": "怪物；巨人",
        "phonetic": "/ˈmɑːnstər/",
        "emoji": "🛌",
        "syllables": [
          "mo",
          "ns",
          "ter"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s2-u6-moon",
        "unitId": "ji-g4s2-u6",
        "en": "moon",
        "zh": "月亮",
        "phonetic": "/muːn/",
        "emoji": "🌙",
        "syllables": [
          "mo",
          "on"
        ],
        "tricky": "oo"
      },
      {
        "id": "ji-g4s2-u6-pool",
        "unitId": "ji-g4s2-u6",
        "en": "pool",
        "zh": "联营；撞球",
        "phonetic": "/puːl/",
        "emoji": "🛌",
        "syllables": [
          "po",
          "ol"
        ],
        "tricky": "oo"
      },
      {
        "id": "ji-g4s2-u6-really",
        "unitId": "ji-g4s2-u6",
        "en": "really",
        "zh": "真的",
        "phonetic": "/ˈriːəli/",
        "emoji": "🛌",
        "syllables": [
          "rea",
          "lly"
        ],
        "tricky": "ea"
      },
      {
        "id": "ji-g4s2-u6-rock-n-roll",
        "unitId": "ji-g4s2-u6",
        "en": "rock'n'roll",
        "zh": "摇滚音乐；摇滚舞曲",
        "phonetic": "",
        "emoji": "🛌",
        "syllables": [
          "rock'n'roll"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s2-u6-russia",
        "unitId": "ji-g4s2-u6",
        "en": "Russia",
        "zh": "俄罗斯",
        "phonetic": "/ˈrʌʃə/",
        "emoji": "🛌",
        "syllables": [
          "Russ",
          "ia"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g4s2-u6-sea",
        "unitId": "ji-g4s2-u6",
        "en": "sea",
        "zh": "大海",
        "phonetic": "/siː/",
        "emoji": "🐟",
        "syllables": [
          "s",
          "ea"
        ],
        "tricky": "ea"
      },
      {
        "id": "ji-g4s2-u6-sweet",
        "unitId": "ji-g4s2-u6",
        "en": "sweet",
        "zh": "糖果；乐趣",
        "phonetic": "/swiːt/",
        "emoji": "🍬",
        "syllables": [
          "swe",
          "et"
        ],
        "tricky": "ee"
      },
      {
        "id": "ji-g4s2-u6-the-great-wall",
        "unitId": "ji-g4s2-u6",
        "en": "the Great Wall",
        "zh": "长城",
        "phonetic": "",
        "emoji": "🛌",
        "syllables": [
          "the",
          "Gre",
          "at",
          "Wa",
          "ll"
        ],
        "tricky": "th"
      },
      {
        "id": "ji-g4s2-u6-tonight",
        "unitId": "ji-g4s2-u6",
        "en": "tonight",
        "zh": "今晚",
        "phonetic": "/təˈnaɪt/",
        "emoji": "🛌",
        "syllables": [
          "to",
          "ni",
          "ght"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g4s2-u6-uncle",
        "unitId": "ji-g4s2-u6",
        "en": "uncle",
        "zh": "叔叔；伯伯",
        "phonetic": "/ˈʌŋkl/",
        "emoji": "👨‍👩‍👧",
        "syllables": [
          "unc",
          "le"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g4s2-u6-visit",
        "unitId": "ji-g4s2-u6",
        "en": "visit",
        "zh": "访问；参观",
        "phonetic": "/ˈvɪzɪt/",
        "emoji": "🛌",
        "syllables": [
          "vi",
          "sit"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g4s2-u6-wash",
        "unitId": "ji-g4s2-u6",
        "en": "wash",
        "zh": "洗涤；洗的衣服",
        "phonetic": "/wɑːʃ/",
        "emoji": "🛌",
        "syllables": [
          "wa",
          "sh"
        ],
        "tricky": "a"
      }
    ]
  },
  {
    "id": "ji-g5s1-u0",
    "edition": "joinin",
    "grade": "g5s1",
    "gradeLabel": "五年级上册",
    "unitLabel": "Starter",
    "title": "新学期起航",
    "icon": "🏖️",
    "themeColor": "#F368E0",
    "bossSkin": "boss_octo",
    "bossName": "深海章鱼机甲王",
    "sticker": {
      "id": "st-ji-g5s1-u0",
      "name": "假期记录官",
      "icon": "🏖️",
      "desc": "攻克 Join In 五年级上册 Starter《新学期起航》解锁"
    },
    "words": [
      {
        "id": "ji-g5s1-u0-beautiful",
        "unitId": "ji-g5s1-u0",
        "en": "beautiful",
        "zh": "美丽的；出色地",
        "phonetic": "/ˈbjuːtɪf(ə)l/",
        "emoji": "🏖️",
        "syllables": [
          "beau",
          "ti",
          "ful"
        ],
        "tricky": "ea"
      },
      {
        "id": "ji-g5s1-u0-clean",
        "unitId": "ji-g5s1-u0",
        "en": "clean",
        "zh": "打扫；干净的",
        "phonetic": "/kliːn/",
        "emoji": "🏖️",
        "syllables": [
          "cle",
          "an"
        ],
        "tricky": "ea"
      },
      {
        "id": "ji-g5s1-u0-hard",
        "unitId": "ji-g5s1-u0",
        "en": "hard",
        "zh": "努力的；困难的",
        "phonetic": "/hɑːrd/",
        "emoji": "🏖️",
        "syllables": [
          "ha",
          "rd"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s1-u0-learn",
        "unitId": "ji-g5s1-u0",
        "en": "learn",
        "zh": "学习；得知",
        "phonetic": "/lɜːrn/",
        "emoji": "🏖️",
        "syllables": [
          "lea",
          "rn"
        ],
        "tricky": "ear"
      },
      {
        "id": "ji-g5s1-u0-new-south-wales",
        "unitId": "ji-g5s1-u0",
        "en": "New South Wales",
        "zh": "新南威尔士(地名)",
        "phonetic": "",
        "emoji": "🏖️",
        "syllables": [
          "New",
          "Sou",
          "th",
          "Wa",
          "les"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g5s1-u0-soon",
        "unitId": "ji-g5s1-u0",
        "en": "soon",
        "zh": "不久；很快",
        "phonetic": "/suːn/",
        "emoji": "🏖️",
        "syllables": [
          "so",
          "on"
        ],
        "tricky": "oo"
      },
      {
        "id": "ji-g5s1-u0-summer-holiday",
        "unitId": "ji-g5s1-u0",
        "en": "summer holiday",
        "zh": "暑假",
        "phonetic": "",
        "emoji": "☀️",
        "syllables": [
          "summ",
          "er",
          "ho",
          "li",
          "day"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g5s1-u0-take",
        "unitId": "ji-g5s1-u0",
        "en": "take",
        "zh": "拿；获得",
        "phonetic": "/teɪk/",
        "emoji": "🏖️",
        "syllables": [
          "ta",
          "ke"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s1-u0-take-photos",
        "unitId": "ji-g5s1-u0",
        "en": "take photos",
        "zh": "拍照",
        "phonetic": "",
        "emoji": "🏖️",
        "syllables": [
          "ta",
          "ke",
          "pho",
          "tos"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s1-u0-time",
        "unitId": "ji-g5s1-u0",
        "en": "time",
        "zh": "时间",
        "phonetic": "/taɪm/",
        "emoji": "⏰",
        "syllables": [
          "ti",
          "me"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g5s1-u0-the-uk",
        "unitId": "ji-g5s1-u0",
        "en": "the UK",
        "zh": "英国",
        "phonetic": "",
        "emoji": "🌍",
        "syllables": [
          "the",
          "UK"
        ],
        "tricky": "th"
      },
      {
        "id": "ji-g5s1-u0-umbrella",
        "unitId": "ji-g5s1-u0",
        "en": "umbrella",
        "zh": "雨伞",
        "phonetic": "/ʌmˈbrelə/",
        "emoji": "☔",
        "syllables": [
          "um",
          "bre",
          "lla"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g5s1-u0-whose",
        "unitId": "ji-g5s1-u0",
        "en": "whose",
        "zh": "谁的",
        "phonetic": "/huːz/",
        "emoji": "🏖️",
        "syllables": [
          "who",
          "se"
        ],
        "tricky": "wh"
      },
      {
        "id": "ji-g5s1-u0-work",
        "unitId": "ji-g5s1-u0",
        "en": "work",
        "zh": "工作",
        "phonetic": "/wɜːrk/",
        "emoji": "🏖️",
        "syllables": [
          "wo",
          "rk"
        ],
        "tricky": "o"
      }
    ]
  },
  {
    "id": "ji-g5s1-u1",
    "edition": "joinin",
    "grade": "g5s1",
    "gradeLabel": "五年级上册",
    "unitLabel": "Unit 1",
    "title": "梦想家族树",
    "icon": "👨‍🍳",
    "themeColor": "#FF9F43",
    "bossSkin": "boss_dino",
    "bossName": "积木暴龙霸王",
    "sticker": {
      "id": "st-ji-g5s1-u1",
      "name": "家族小画师",
      "icon": "👨‍🍳",
      "desc": "攻克 Join In 五年级上册 Unit 1《梦想家族树》解锁"
    },
    "words": [
      {
        "id": "ji-g5s1-u1-both",
        "unitId": "ji-g5s1-u1",
        "en": "both",
        "zh": "两者都",
        "phonetic": "/boʊθ/",
        "emoji": "👨‍🍳",
        "syllables": [
          "bo",
          "th"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s1-u1-change",
        "unitId": "ji-g5s1-u1",
        "en": "change",
        "zh": "变化；找回的零钱",
        "phonetic": "/tʃeɪndʒ/",
        "emoji": "👨‍🍳",
        "syllables": [
          "cha",
          "nge"
        ],
        "tricky": "ch"
      },
      {
        "id": "ji-g5s1-u1-come-in",
        "unitId": "ji-g5s1-u1",
        "en": "come in",
        "zh": "进来",
        "phonetic": "",
        "emoji": "👨‍🍳",
        "syllables": [
          "co",
          "me",
          "in"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s1-u1-come-on",
        "unitId": "ji-g5s1-u1",
        "en": "come on",
        "zh": "加油；快点",
        "phonetic": "",
        "emoji": "👨‍🍳",
        "syllables": [
          "co",
          "me",
          "on"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s1-u1-cook",
        "unitId": "ji-g5s1-u1",
        "en": "cook",
        "zh": "厨师；厨子",
        "phonetic": "/kʊk/",
        "emoji": "🍳",
        "syllables": [
          "co",
          "ok"
        ],
        "tricky": "oo"
      },
      {
        "id": "ji-g5s1-u1-cousin",
        "unitId": "ji-g5s1-u1",
        "en": "cousin",
        "zh": "堂(表)兄弟姐妹",
        "phonetic": "/ˈkʌzn/",
        "emoji": "👨‍👩‍👧",
        "syllables": [
          "cou",
          "sin"
        ],
        "tricky": "ou"
      },
      {
        "id": "ji-g5s1-u1-doctor",
        "unitId": "ji-g5s1-u1",
        "en": "doctor",
        "zh": "修理；篡改",
        "phonetic": "/ˈdɑːktər/",
        "emoji": "🩺",
        "syllables": [
          "doct",
          "or"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s1-u1-driver",
        "unitId": "ji-g5s1-u1",
        "en": "driver",
        "zh": "驾驶员；驱动程序",
        "phonetic": "/ˈdraɪvər/",
        "emoji": "👨‍🍳",
        "syllables": [
          "dri",
          "ver"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g5s1-u1-family",
        "unitId": "ji-g5s1-u1",
        "en": "family",
        "zh": "家庭；亲属",
        "phonetic": "/ˈfæməli/",
        "emoji": "👨‍👩‍👧",
        "syllables": [
          "fa",
          "mi",
          "ly"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s1-u1-fantastic",
        "unitId": "ji-g5s1-u1",
        "en": "fantastic",
        "zh": "古怪的人；奇异的",
        "phonetic": "/fænˈtæstɪk/",
        "emoji": "👨‍🍳",
        "syllables": [
          "fant",
          "ast",
          "ic"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s1-u1-farmer",
        "unitId": "ji-g5s1-u1",
        "en": "farmer",
        "zh": "农夫；农民",
        "phonetic": "/ˈfɑːrmər/",
        "emoji": "👨‍🍳",
        "syllables": [
          "farm",
          "er"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s1-u1-grandfather",
        "unitId": "ji-g5s1-u1",
        "en": "grandfather",
        "zh": "祖父；始祖",
        "phonetic": "/ˈɡrænfɑːðər/",
        "emoji": "👨‍🍳",
        "syllables": [
          "grand",
          "fath",
          "er"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s1-u1-grandmother",
        "unitId": "ji-g5s1-u1",
        "en": "grandmother",
        "zh": "祖母；女祖先",
        "phonetic": "/ˈɡrænmʌðər/",
        "emoji": "👨‍🍳",
        "syllables": [
          "grand",
          "moth",
          "er"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s1-u1-grandparent",
        "unitId": "ji-g5s1-u1",
        "en": "grandparent",
        "zh": "祖父母；祖父或祖母",
        "phonetic": "/ˈɡrænperənt/",
        "emoji": "👨‍🍳",
        "syllables": [
          "grand",
          "pa",
          "rent"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s1-u1-granny",
        "unitId": "ji-g5s1-u1",
        "en": "granny",
        "zh": "奶奶；外婆",
        "phonetic": "/ˈɡræni/",
        "emoji": "👨‍🍳",
        "syllables": [
          "gra",
          "nny"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s1-u1-introduce",
        "unitId": "ji-g5s1-u1",
        "en": "introduce",
        "zh": "介绍；引进",
        "phonetic": "/ˌɪntrəˈduːs/",
        "emoji": "👨‍🍳",
        "syllables": [
          "int",
          "ro",
          "duce"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g5s1-u1-little-red-riding-hood",
        "unitId": "ji-g5s1-u1",
        "en": "Little Red Riding Hood",
        "zh": "小红帽；小红帽的故事",
        "phonetic": "",
        "emoji": "🟥",
        "syllables": [
          "Litt",
          "le",
          "Red",
          "Ri",
          "ding",
          "Ho",
          "od"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g5s1-u1-member",
        "unitId": "ji-g5s1-u1",
        "en": "member",
        "zh": "成员；会员",
        "phonetic": "/ˈmembər/",
        "emoji": "👨‍🍳",
        "syllables": [
          "memb",
          "er"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g5s1-u1-nurse",
        "unitId": "ji-g5s1-u1",
        "en": "nurse",
        "zh": "看护；护理",
        "phonetic": "/nɜːrs/",
        "emoji": "🩺",
        "syllables": [
          "nur",
          "se"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g5s1-u1-phone",
        "unitId": "ji-g5s1-u1",
        "en": "phone",
        "zh": "电话；耳机",
        "phonetic": "/foʊn/",
        "emoji": "👨‍🍳",
        "syllables": [
          "pho",
          "ne"
        ],
        "tricky": "ph"
      },
      {
        "id": "ji-g5s1-u1-police",
        "unitId": "ji-g5s1-u1",
        "en": "police",
        "zh": "警察；警方",
        "phonetic": "/pəˈliːs/",
        "emoji": "👮",
        "syllables": [
          "po",
          "li",
          "ce"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s1-u1-problem",
        "unitId": "ji-g5s1-u1",
        "en": "problem",
        "zh": "难题；引起麻烦的人",
        "phonetic": "/ˈprɑːbləm/",
        "emoji": "👨‍🍳",
        "syllables": [
          "pr",
          "ob",
          "lem"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s1-u1-role",
        "unitId": "ji-g5s1-u1",
        "en": "role",
        "zh": "角色；任务",
        "phonetic": "/roʊl/",
        "emoji": "👨‍🍳",
        "syllables": [
          "ro",
          "le"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s1-u1-run-away",
        "unitId": "ji-g5s1-u1",
        "en": "run away",
        "zh": "私奔；逃",
        "phonetic": "",
        "emoji": "🏃",
        "syllables": [
          "run",
          "aw",
          "ay"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g5s1-u1-scene",
        "unitId": "ji-g5s1-u1",
        "en": "scene",
        "zh": "场面；情景",
        "phonetic": "/siːn/",
        "emoji": "👨‍🍳",
        "syllables": [
          "sce",
          "ne"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g5s1-u1-taxi",
        "unitId": "ji-g5s1-u1",
        "en": "taxi",
        "zh": "出租车",
        "phonetic": "/ˈtæksi/",
        "emoji": "🚗",
        "syllables": [
          "ta",
          "xi"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s1-u1-these",
        "unitId": "ji-g5s1-u1",
        "en": "these",
        "zh": "这些",
        "phonetic": "/ðiːz/",
        "emoji": "👨‍🍳",
        "syllables": [
          "the",
          "se"
        ],
        "tricky": "th"
      },
      {
        "id": "ji-g5s1-u1-walk-off",
        "unitId": "ji-g5s1-u1",
        "en": "walk off",
        "zh": "离开；用走路来消散",
        "phonetic": "",
        "emoji": "🏃",
        "syllables": [
          "wa",
          "lk",
          "off"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s1-u1-woods",
        "unitId": "ji-g5s1-u1",
        "en": "woods",
        "zh": "树林；森林",
        "phonetic": "/wʊdz/",
        "emoji": "👨‍🍳",
        "syllables": [
          "woo",
          "ds"
        ],
        "tricky": "oo"
      },
      {
        "id": "ji-g5s1-u1-word",
        "unitId": "ji-g5s1-u1",
        "en": "word",
        "zh": "单词；话语",
        "phonetic": "/wɜːrd/",
        "emoji": "👨‍🍳",
        "syllables": [
          "wo",
          "rd"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s1-u1-worker",
        "unitId": "ji-g5s1-u1",
        "en": "worker",
        "zh": "工人；劳动者",
        "phonetic": "/ˈwɜːrkər/",
        "emoji": "👨‍🍳",
        "syllables": [
          "work",
          "er"
        ],
        "tricky": "o"
      }
    ]
  },
  {
    "id": "ji-g5s1-u2",
    "edition": "joinin",
    "grade": "g5s1",
    "gradeLabel": "五年级上册",
    "unitLabel": "Unit 2",
    "title": "校园乐队秀",
    "icon": "🎸",
    "themeColor": "#54A0FF",
    "bossSkin": "boss_dj",
    "bossName": "DJ 墨水大魔王",
    "sticker": {
      "id": "st-ji-g5s1-u2",
      "name": "乐队小鼓手",
      "icon": "🎸",
      "desc": "攻克 Join In 五年级上册 Unit 2《校园乐队秀》解锁"
    },
    "words": [
      {
        "id": "ji-g5s1-u2-always",
        "unitId": "ji-g5s1-u2",
        "en": "always",
        "zh": "永远；一直",
        "phonetic": "/ˈɔːlweɪz/",
        "emoji": "🎸",
        "syllables": [
          "alw",
          "ays"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s1-u2-band",
        "unitId": "ji-g5s1-u2",
        "en": "band",
        "zh": "乐队",
        "phonetic": "/bænd/",
        "emoji": "🎵",
        "syllables": [
          "ba",
          "nd"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s1-u2-because",
        "unitId": "ji-g5s1-u2",
        "en": "because",
        "zh": "因为",
        "phonetic": "/bɪˈkəz/",
        "emoji": "🎸",
        "syllables": [
          "be",
          "cau",
          "se"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g5s1-u2-bell",
        "unitId": "ji-g5s1-u2",
        "en": "bell",
        "zh": "铃铛；钟声",
        "phonetic": "/bel/",
        "emoji": "🎸",
        "syllables": [
          "be",
          "ll"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g5s1-u2-bring",
        "unitId": "ji-g5s1-u2",
        "en": "bring",
        "zh": "带来；促使",
        "phonetic": "/brɪŋ/",
        "emoji": "🎸",
        "syllables": [
          "bri",
          "ng"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g5s1-u2-cool",
        "unitId": "ji-g5s1-u2",
        "en": "cool",
        "zh": "凉爽的；酷的",
        "phonetic": "/kuːl/",
        "emoji": "🍁",
        "syllables": [
          "co",
          "ol"
        ],
        "tricky": "oo"
      },
      {
        "id": "ji-g5s1-u2-darling",
        "unitId": "ji-g5s1-u2",
        "en": "darling",
        "zh": "亲爱的",
        "phonetic": "/ˈdɑːrlɪŋ/",
        "emoji": "🎸",
        "syllables": [
          "da",
          "rl",
          "ing"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s1-u2-dollar",
        "unitId": "ji-g5s1-u2",
        "en": "dollar",
        "zh": "美元",
        "phonetic": "/ˈdɑːlər/",
        "emoji": "🎸",
        "syllables": [
          "doll",
          "ar"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s1-u2-easy",
        "unitId": "ji-g5s1-u2",
        "en": "easy",
        "zh": "容易的；舒适的",
        "phonetic": "/ˈiːzi/",
        "emoji": "🎸",
        "syllables": [
          "ea",
          "sy"
        ],
        "tricky": "ea"
      },
      {
        "id": "ji-g5s1-u2-everywhere",
        "unitId": "ji-g5s1-u2",
        "en": "everywhere",
        "zh": "到处",
        "phonetic": "/ˈevriwer/",
        "emoji": "🎸",
        "syllables": [
          "eve",
          "rywh",
          "ere"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g5s1-u2-friendship",
        "unitId": "ji-g5s1-u2",
        "en": "friendship",
        "zh": "友谊；友爱",
        "phonetic": "/ˈfrendʃɪp/",
        "emoji": "🎸",
        "syllables": [
          "fri",
          "end",
          "ship"
        ],
        "tricky": "ie"
      },
      {
        "id": "ji-g5s1-u2-hurt",
        "unitId": "ji-g5s1-u2",
        "en": "hurt",
        "zh": "痛苦；危害",
        "phonetic": "/hɜːrt/",
        "emoji": "🩺",
        "syllables": [
          "hu",
          "rt"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g5s1-u2-luck",
        "unitId": "ji-g5s1-u2",
        "en": "luck",
        "zh": "运气；幸运",
        "phonetic": "/lʌk/",
        "emoji": "🎸",
        "syllables": [
          "lu",
          "ck"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g5s1-u2-mascot",
        "unitId": "ji-g5s1-u2",
        "en": "mascot",
        "zh": "吉祥物；福神",
        "phonetic": "/ˈmæskɑːt/",
        "emoji": "🎸",
        "syllables": [
          "masc",
          "ot"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s1-u2-necklace",
        "unitId": "ji-g5s1-u2",
        "en": "necklace",
        "zh": "项链",
        "phonetic": "/ˈnekləs/",
        "emoji": "🎸",
        "syllables": [
          "neck",
          "la",
          "ce"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g5s1-u2-olympic",
        "unitId": "ji-g5s1-u2",
        "en": "Olympic",
        "zh": "奥林匹斯山的；奥林匹亚的",
        "phonetic": "/əˈlɪmpɪk/",
        "emoji": "🎸",
        "syllables": [
          "Ol",
          "ym",
          "pic"
        ],
        "tricky": "O"
      },
      {
        "id": "ji-g5s1-u2-popular",
        "unitId": "ji-g5s1-u2",
        "en": "popular",
        "zh": "流行的；通俗的",
        "phonetic": "/ˈpɑːpjələr/",
        "emoji": "🎸",
        "syllables": [
          "po",
          "pu",
          "lar"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s1-u2-puma-ranch",
        "unitId": "ji-g5s1-u2",
        "en": "Puma Ranch",
        "zh": "美洲狮牧场(地名)",
        "phonetic": "",
        "emoji": "🎸",
        "syllables": [
          "Pu",
          "ma",
          "Ran",
          "ch"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g5s1-u2-ring",
        "unitId": "ji-g5s1-u2",
        "en": "ring",
        "zh": "戒指；铃声",
        "phonetic": "/rɪŋ/",
        "emoji": "🎸",
        "syllables": [
          "ri",
          "ng"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g5s1-u2-shell",
        "unitId": "ji-g5s1-u2",
        "en": "shell",
        "zh": "壳；贝壳",
        "phonetic": "/ʃel/",
        "emoji": "🎸",
        "syllables": [
          "she",
          "ll"
        ],
        "tricky": "sh"
      },
      {
        "id": "ji-g5s1-u2-silver",
        "unitId": "ji-g5s1-u2",
        "en": "silver",
        "zh": "银；银器",
        "phonetic": "/ˈsɪlvər/",
        "emoji": "🎸",
        "syllables": [
          "silv",
          "er"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g5s1-u2-soft-toy",
        "unitId": "ji-g5s1-u2",
        "en": "soft toy",
        "zh": "软体玩具",
        "phonetic": "",
        "emoji": "🎸",
        "syllables": [
          "so",
          "ft",
          "toy"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s1-u2-test",
        "unitId": "ji-g5s1-u2",
        "en": "test",
        "zh": "试验；检验",
        "phonetic": "/test/",
        "emoji": "🎸",
        "syllables": [
          "te",
          "st"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g5s1-u2-watch-out",
        "unitId": "ji-g5s1-u2",
        "en": "watch out",
        "zh": "当心；留神",
        "phonetic": "",
        "emoji": "⏰",
        "syllables": [
          "wat",
          "ch",
          "out"
        ],
        "tricky": "a"
      }
    ]
  },
  {
    "id": "ji-g5s1-u3",
    "edition": "joinin",
    "grade": "g5s1",
    "gradeLabel": "五年级上册",
    "unitLabel": "Unit 3",
    "title": "环澳耐力赛",
    "icon": "🚴",
    "themeColor": "#10AC84",
    "bossSkin": "boss_octo",
    "bossName": "深海章鱼机甲王",
    "sticker": {
      "id": "st-ji-g5s1-u3",
      "name": "运动小飞人",
      "icon": "🚴",
      "desc": "攻克 Join In 五年级上册 Unit 3《环澳耐力赛》解锁"
    },
    "words": [
      {
        "id": "ji-g5s1-u3-answer",
        "unitId": "ji-g5s1-u3",
        "en": "answer",
        "zh": "回答；答案",
        "phonetic": "/ˈænsər/",
        "emoji": "🚴",
        "syllables": [
          "ans",
          "wer"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s1-u3-athlete",
        "unitId": "ji-g5s1-u3",
        "en": "athlete",
        "zh": "运动员；体育家",
        "phonetic": "/ˈæθliːt/",
        "emoji": "🚴",
        "syllables": [
          "ath",
          "le",
          "te"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s1-u3-collect",
        "unitId": "ji-g5s1-u3",
        "en": "collect",
        "zh": "收集；募捐",
        "phonetic": "/kəˈlekt/",
        "emoji": "🚴",
        "syllables": [
          "co",
          "ll",
          "ect"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s1-u3-cyclist",
        "unitId": "ji-g5s1-u3",
        "en": "cyclist",
        "zh": "骑自行车的人",
        "phonetic": "/ˈsaɪklɪst/",
        "emoji": "🚲",
        "syllables": [
          "cy",
          "cl",
          "ist"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g5s1-u3-end",
        "unitId": "ji-g5s1-u3",
        "en": "end",
        "zh": "结束；末端",
        "phonetic": "/end/",
        "emoji": "🚴",
        "syllables": [
          "e",
          "nd"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g5s1-u3-go",
        "unitId": "ji-g5s1-u3",
        "en": "go",
        "zh": "去；进行",
        "phonetic": "/ɡoʊ/",
        "emoji": "🏃",
        "syllables": [
          "go"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s1-u3-kilometre",
        "unitId": "ji-g5s1-u3",
        "en": "kilometre",
        "zh": "千米；公里",
        "phonetic": "/kɪˈlɑːmɪtər/",
        "emoji": "📏",
        "syllables": [
          "ki",
          "lo",
          "metre"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g5s1-u3-opera-house",
        "unitId": "ji-g5s1-u3",
        "en": "opera house",
        "zh": "歌剧院",
        "phonetic": "",
        "emoji": "🚴",
        "syllables": [
          "ope",
          "ra",
          "hou",
          "se"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s1-u3-quarter",
        "unitId": "ji-g5s1-u3",
        "en": "quarter",
        "zh": "一刻钟；四分之一",
        "phonetic": "/ˈkwɔːrtər/",
        "emoji": "🚴",
        "syllables": [
          "qu",
          "ar",
          "ter"
        ],
        "tricky": "qu"
      },
      {
        "id": "ji-g5s1-u3-say",
        "unitId": "ji-g5s1-u3",
        "en": "say",
        "zh": "讲；说明",
        "phonetic": "/seɪ/",
        "emoji": "🚴",
        "syllables": [
          "s",
          "ay"
        ],
        "tricky": "ay"
      },
      {
        "id": "ji-g5s1-u3-special",
        "unitId": "ji-g5s1-u3",
        "en": "special",
        "zh": "特别的",
        "phonetic": "/ˈspeʃl/",
        "emoji": "🚴",
        "syllables": [
          "sp",
          "ec",
          "ial"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g5s1-u3-spot",
        "unitId": "ji-g5s1-u3",
        "en": "spot",
        "zh": "地点；斑点",
        "phonetic": "/spɑːt/",
        "emoji": "🚴",
        "syllables": [
          "sp",
          "ot"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s1-u3-stamp",
        "unitId": "ji-g5s1-u3",
        "en": "stamp",
        "zh": "邮票；印记",
        "phonetic": "/stæmp/",
        "emoji": "🚴",
        "syllables": [
          "sta",
          "mp"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s1-u3-tell",
        "unitId": "ji-g5s1-u3",
        "en": "tell",
        "zh": "告诉；说",
        "phonetic": "/tel/",
        "emoji": "🚴",
        "syllables": [
          "te",
          "ll"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g5s1-u3-time",
        "unitId": "ji-g5s1-u3",
        "en": "time",
        "zh": "时间",
        "phonetic": "/taɪm/",
        "emoji": "⏰",
        "syllables": [
          "ti",
          "me"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g5s1-u3-top",
        "unitId": "ji-g5s1-u3",
        "en": "top",
        "zh": "顶部；顶端",
        "phonetic": "/tɑːp/",
        "emoji": "🚴",
        "syllables": [
          "t",
          "op"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s1-u3-train",
        "unitId": "ji-g5s1-u3",
        "en": "train",
        "zh": "火车；训练",
        "phonetic": "/treɪn/",
        "emoji": "🚆",
        "syllables": [
          "tra",
          "in"
        ],
        "tricky": "ai"
      },
      {
        "id": "ji-g5s1-u3-yours",
        "unitId": "ji-g5s1-u3",
        "en": "Yours",
        "zh": "你的；你们的",
        "phonetic": "",
        "emoji": "🚴",
        "syllables": [
          "You",
          "rs"
        ],
        "tricky": "our"
      }
    ]
  },
  {
    "id": "ji-g5s1-u4",
    "edition": "joinin",
    "grade": "g5s1",
    "gradeLabel": "五年级上册",
    "unitLabel": "Unit 4",
    "title": "漫画集换社",
    "icon": "✉️",
    "themeColor": "#FF6B6B",
    "bossSkin": "boss_dino",
    "bossName": "积木暴龙霸王",
    "sticker": {
      "id": "st-ji-g5s1-u4",
      "name": "收藏小玩家",
      "icon": "✉️",
      "desc": "攻克 Join In 五年级上册 Unit 4《漫画集换社》解锁"
    },
    "words": [
      {
        "id": "ji-g5s1-u4-autograph",
        "unitId": "ji-g5s1-u4",
        "en": "autograph",
        "zh": "亲笔签名",
        "phonetic": "/ˈɔːtəɡræf/",
        "emoji": "✉️",
        "syllables": [
          "au",
          "togr",
          "aph"
        ],
        "tricky": "au"
      },
      {
        "id": "ji-g5s1-u4-comic",
        "unitId": "ji-g5s1-u4",
        "en": "comic",
        "zh": "连环漫画；喜剧演员",
        "phonetic": "/ˈkɑːmɪk/",
        "emoji": "📖",
        "syllables": [
          "co",
          "mic"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s1-u4-email",
        "unitId": "ji-g5s1-u4",
        "en": "email",
        "zh": "电子邮件",
        "phonetic": "/ˈiːmeɪl/",
        "emoji": "💻",
        "syllables": [
          "ema",
          "il"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g5s1-u4-for",
        "unitId": "ji-g5s1-u4",
        "en": "for",
        "zh": "为了；给",
        "phonetic": "/fər/",
        "emoji": "✉️",
        "syllables": [
          "f",
          "or"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s1-u4-gone",
        "unitId": "ji-g5s1-u4",
        "en": "gone",
        "zh": "去；离去的",
        "phonetic": "/ɡɔːn/",
        "emoji": "✉️",
        "syllables": [
          "go",
          "ne"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s1-u4-hat",
        "unitId": "ji-g5s1-u4",
        "en": "hat",
        "zh": "帽子",
        "phonetic": "/hæt/",
        "emoji": "🧢",
        "syllables": [
          "h",
          "at"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s1-u4-postcard",
        "unitId": "ji-g5s1-u4",
        "en": "postcard",
        "zh": "明信片",
        "phonetic": "/ˈpoʊstkɑːrd/",
        "emoji": "✉️",
        "syllables": [
          "po",
          "stc",
          "ard"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s1-u4-sticker",
        "unitId": "ji-g5s1-u4",
        "en": "sticker",
        "zh": "贴纸",
        "phonetic": "/ˈstɪkər/",
        "emoji": "✉️",
        "syllables": [
          "st",
          "ic",
          "ker"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g5s1-u4-take",
        "unitId": "ji-g5s1-u4",
        "en": "take",
        "zh": "拿；获得",
        "phonetic": "/teɪk/",
        "emoji": "✉️",
        "syllables": [
          "ta",
          "ke"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s1-u4-thief",
        "unitId": "ji-g5s1-u4",
        "en": "thief",
        "zh": "小偷；贼",
        "phonetic": "/θiːf/",
        "emoji": "✉️",
        "syllables": [
          "thi",
          "ef"
        ],
        "tricky": "th"
      }
    ]
  },
  {
    "id": "ji-g5s1-u5",
    "edition": "joinin",
    "grade": "g5s1",
    "gradeLabel": "五年级上册",
    "unitLabel": "Unit 5",
    "title": "花园小秘密",
    "icon": "🌸",
    "themeColor": "#A55EEA",
    "bossSkin": "boss_dj",
    "bossName": "DJ 墨水大魔王",
    "sticker": {
      "id": "st-ji-g5s1-u5",
      "name": "园丁小专家",
      "icon": "🌸",
      "desc": "攻克 Join In 五年级上册 Unit 5《花园小秘密》解锁"
    },
    "words": [
      {
        "id": "ji-g5s1-u5-also",
        "unitId": "ji-g5s1-u5",
        "en": "also",
        "zh": "也；同样",
        "phonetic": "/ˈɔːlsoʊ/",
        "emoji": "🌸",
        "syllables": [
          "al",
          "so"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s1-u5-broken",
        "unitId": "ji-g5s1-u5",
        "en": "broken",
        "zh": "折断；打碎",
        "phonetic": "/ˈbroʊkən/",
        "emoji": "🌸",
        "syllables": [
          "bro",
          "ken"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s1-u5-bush",
        "unitId": "ji-g5s1-u5",
        "en": "bush",
        "zh": "灌木；矮树丛",
        "phonetic": "/bʊʃ/",
        "emoji": "🌸",
        "syllables": [
          "bu",
          "sh"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g5s1-u5-buy",
        "unitId": "ji-g5s1-u5",
        "en": "buy",
        "zh": "购买；买卖",
        "phonetic": "/baɪ/",
        "emoji": "🌸",
        "syllables": [
          "b",
          "uy"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g5s1-u5-candy",
        "unitId": "ji-g5s1-u5",
        "en": "candy",
        "zh": "糖果",
        "phonetic": "/ˈkændi/",
        "emoji": "🍬",
        "syllables": [
          "can",
          "dy"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s1-u5-chewing-gum",
        "unitId": "ji-g5s1-u5",
        "en": "chewing gum",
        "zh": "口香糖",
        "phonetic": "/ˈtʃuːɪŋ ɡʌm/",
        "emoji": "🌸",
        "syllables": [
          "ch",
          "ew",
          "ing",
          "gum"
        ],
        "tricky": "ch"
      },
      {
        "id": "ji-g5s1-u5-flower",
        "unitId": "ji-g5s1-u5",
        "en": "flower",
        "zh": "花",
        "phonetic": "/ˈflaʊər/",
        "emoji": "🌸",
        "syllables": [
          "flo",
          "wer"
        ],
        "tricky": "ow"
      },
      {
        "id": "ji-g5s1-u5-garden",
        "unitId": "ji-g5s1-u5",
        "en": "garden",
        "zh": "花园",
        "phonetic": "/ˈɡɑːrdn/",
        "emoji": "🌸",
        "syllables": [
          "gard",
          "en"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s1-u5-happen",
        "unitId": "ji-g5s1-u5",
        "en": "happen",
        "zh": "发生；碰巧",
        "phonetic": "/ˈhæpən/",
        "emoji": "🌸",
        "syllables": [
          "happ",
          "en"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s1-u5-hide",
        "unitId": "ji-g5s1-u5",
        "en": "hide",
        "zh": "躲藏；兽皮",
        "phonetic": "/haɪd/",
        "emoji": "🌸",
        "syllables": [
          "hi",
          "de"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g5s1-u5-pass",
        "unitId": "ji-g5s1-u5",
        "en": "pass",
        "zh": "及格；经过",
        "phonetic": "/pæs/",
        "emoji": "🌸",
        "syllables": [
          "pa",
          "ss"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s1-u5-pick",
        "unitId": "ji-g5s1-u5",
        "en": "pick",
        "zh": "选择；鹤嘴锄",
        "phonetic": "/pɪk/",
        "emoji": "🌸",
        "syllables": [
          "pi",
          "ck"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g5s1-u5-plum",
        "unitId": "ji-g5s1-u5",
        "en": "plum",
        "zh": "李子；梅子",
        "phonetic": "/plʌm/",
        "emoji": "🌸",
        "syllables": [
          "pl",
          "um"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g5s1-u5-shall",
        "unitId": "ji-g5s1-u5",
        "en": "shall",
        "zh": "应；会",
        "phonetic": "/ʃəl/",
        "emoji": "🌸",
        "syllables": [
          "sha",
          "ll"
        ],
        "tricky": "sh"
      },
      {
        "id": "ji-g5s1-u5-till",
        "unitId": "ji-g5s1-u5",
        "en": "till",
        "zh": "直到",
        "phonetic": "/tɪl/",
        "emoji": "🌸",
        "syllables": [
          "ti",
          "ll"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g5s1-u5-wait",
        "unitId": "ji-g5s1-u5",
        "en": "wait",
        "zh": "等待；等候",
        "phonetic": "/weɪt/",
        "emoji": "🌸",
        "syllables": [
          "wa",
          "it"
        ],
        "tricky": "ai"
      },
      {
        "id": "ji-g5s1-u5-weekend",
        "unitId": "ji-g5s1-u5",
        "en": "weekend",
        "zh": "周末",
        "phonetic": "/ˈwiːkend/",
        "emoji": "📅",
        "syllables": [
          "we",
          "ek",
          "end"
        ],
        "tricky": "ee"
      }
    ]
  },
  {
    "id": "ji-g5s1-u6",
    "edition": "joinin",
    "grade": "g5s1",
    "gradeLabel": "五年级上册",
    "unitLabel": "Unit 6",
    "title": "古堡幻梦游",
    "icon": "🏰",
    "themeColor": "#00D2D3",
    "bossSkin": "boss_octo",
    "bossName": "深海章鱼机甲王",
    "sticker": {
      "id": "st-ji-g5s1-u6",
      "name": "古堡冒险王",
      "icon": "🏰",
      "desc": "攻克 Join In 五年级上册 Unit 6《古堡幻梦游》解锁"
    },
    "words": [
      {
        "id": "ji-g5s1-u6-alright",
        "unitId": "ji-g5s1-u6",
        "en": "alright",
        "zh": "好吧；行",
        "phonetic": "/ɔːlˈraɪt/",
        "emoji": "🏰",
        "syllables": [
          "al",
          "ri",
          "ght"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s1-u6-around",
        "unitId": "ji-g5s1-u6",
        "en": "around",
        "zh": "四处；在…周围",
        "phonetic": "/əˈraʊnd/",
        "emoji": "🏰",
        "syllables": [
          "aro",
          "und"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s1-u6-cartoon",
        "unitId": "ji-g5s1-u6",
        "en": "cartoon",
        "zh": "卡通片；动画片",
        "phonetic": "/kɑːrˈtuːn/",
        "emoji": "🏰",
        "syllables": [
          "ca",
          "rt",
          "oon"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s1-u6-castle",
        "unitId": "ji-g5s1-u6",
        "en": "castle",
        "zh": "城堡；象棋中的车",
        "phonetic": "/ˈkæsl/",
        "emoji": "🏰",
        "syllables": [
          "cast",
          "le"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s1-u6-down",
        "unitId": "ji-g5s1-u6",
        "en": "down",
        "zh": "沿着；往下",
        "phonetic": "/daʊn/",
        "emoji": "🏰",
        "syllables": [
          "do",
          "wn"
        ],
        "tricky": "ow"
      },
      {
        "id": "ji-g5s1-u6-dream",
        "unitId": "ji-g5s1-u6",
        "en": "dream",
        "zh": "梦；梦想",
        "phonetic": "/driːm/",
        "emoji": "🛋️",
        "syllables": [
          "dre",
          "am"
        ],
        "tricky": "ea"
      },
      {
        "id": "ji-g5s1-u6-dust",
        "unitId": "ji-g5s1-u6",
        "en": "dust",
        "zh": "灰尘",
        "phonetic": "/dʌst/",
        "emoji": "🏰",
        "syllables": [
          "du",
          "st"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g5s1-u6-dvd",
        "unitId": "ji-g5s1-u6",
        "en": "DVD",
        "zh": "DVD 光盘",
        "phonetic": "/ˌdiː viː ˈdiː/",
        "emoji": "💻",
        "syllables": [
          "D",
          "VD"
        ],
        "tricky": "VD"
      },
      {
        "id": "ji-g5s1-u6-fast-asleep",
        "unitId": "ji-g5s1-u6",
        "en": "fast asleep",
        "zh": "熟睡",
        "phonetic": "",
        "emoji": "🛋️",
        "syllables": [
          "fa",
          "st",
          "asl",
          "eep"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s1-u6-film",
        "unitId": "ji-g5s1-u6",
        "en": "film",
        "zh": "电影；薄膜",
        "phonetic": "/fɪlm/",
        "emoji": "🎬",
        "syllables": [
          "fi",
          "lm"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g5s1-u6-funny",
        "unitId": "ji-g5s1-u6",
        "en": "funny",
        "zh": "有趣的；滑稽的",
        "phonetic": "/ˈfʌni/",
        "emoji": "😄",
        "syllables": [
          "fun",
          "ny"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g5s1-u6-ghost",
        "unitId": "ji-g5s1-u6",
        "en": "ghost",
        "zh": "鬼；幽灵",
        "phonetic": "/ɡoʊst/",
        "emoji": "🏰",
        "syllables": [
          "gho",
          "st"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s1-u6-hurry-up",
        "unitId": "ji-g5s1-u6",
        "en": "Hurry up!",
        "zh": "快点！",
        "phonetic": "/'hɜːrɪ ʌp/",
        "emoji": "🏰",
        "syllables": [
          "Hur",
          "ry",
          "up!"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g5s1-u6-just-a-minute",
        "unitId": "ji-g5s1-u6",
        "en": "just a minute",
        "zh": "等一下",
        "phonetic": "",
        "emoji": "⏰",
        "syllables": [
          "ju",
          "st",
          "a",
          "mi",
          "nu",
          "te"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g5s1-u6-key",
        "unitId": "ji-g5s1-u6",
        "en": "key",
        "zh": "钥匙；关键",
        "phonetic": "/kiː/",
        "emoji": "🏰",
        "syllables": [
          "k",
          "ey"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g5s1-u6-little",
        "unitId": "ji-g5s1-u6",
        "en": "little",
        "zh": "小的；很少的",
        "phonetic": "/ˈlɪtl/",
        "emoji": "🏰",
        "syllables": [
          "litt",
          "le"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g5s1-u6-lock",
        "unitId": "ji-g5s1-u6",
        "en": "lock",
        "zh": "锁；锁上",
        "phonetic": "/lɑːk/",
        "emoji": "🏰",
        "syllables": [
          "lo",
          "ck"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s1-u6-open",
        "unitId": "ji-g5s1-u6",
        "en": "open",
        "zh": "公开的；敞开的",
        "phonetic": "/ˈoʊpən/",
        "emoji": "🏰",
        "syllables": [
          "op",
          "en"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s1-u6-path",
        "unitId": "ji-g5s1-u6",
        "en": "path",
        "zh": "道路；小路",
        "phonetic": "/pæθ/",
        "emoji": "🏰",
        "syllables": [
          "pa",
          "th"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s1-u6-pond",
        "unitId": "ji-g5s1-u6",
        "en": "pond",
        "zh": "池塘；筑成池塘",
        "phonetic": "/pɑːnd/",
        "emoji": "🏰",
        "syllables": [
          "po",
          "nd"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s1-u6-prince",
        "unitId": "ji-g5s1-u6",
        "en": "prince",
        "zh": "王子；国君",
        "phonetic": "/prɪns/",
        "emoji": "🏰",
        "syllables": [
          "pri",
          "nce"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g5s1-u6-quickly",
        "unitId": "ji-g5s1-u6",
        "en": "quickly",
        "zh": "迅速地；很快地",
        "phonetic": "/ˈkwɪkli/",
        "emoji": "🏰",
        "syllables": [
          "qu",
          "ic",
          "kly"
        ],
        "tricky": "qu"
      },
      {
        "id": "ji-g5s1-u6-right-now",
        "unitId": "ji-g5s1-u6",
        "en": "right now",
        "zh": "目前；方才",
        "phonetic": "",
        "emoji": "🏰",
        "syllables": [
          "rig",
          "ht",
          "now"
        ],
        "tricky": "igh"
      },
      {
        "id": "ji-g5s1-u6-sleep",
        "unitId": "ji-g5s1-u6",
        "en": "sleep",
        "zh": "睡眠；睡",
        "phonetic": "/sliːp/",
        "emoji": "🛋️",
        "syllables": [
          "sle",
          "ep"
        ],
        "tricky": "ee"
      },
      {
        "id": "ji-g5s1-u6-sometimes",
        "unitId": "ji-g5s1-u6",
        "en": "sometimes",
        "zh": "有时；间或",
        "phonetic": "/ˈsʌmtaɪmz/",
        "emoji": "🏰",
        "syllables": [
          "so",
          "me",
          "times"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s1-u6-talk",
        "unitId": "ji-g5s1-u6",
        "en": "talk",
        "zh": "谈话；演讲",
        "phonetic": "/tɔːk/",
        "emoji": "🏰",
        "syllables": [
          "ta",
          "lk"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s1-u6-travel",
        "unitId": "ji-g5s1-u6",
        "en": "travel",
        "zh": "旅行；游历",
        "phonetic": "/ˈtrævl/",
        "emoji": "🏰",
        "syllables": [
          "tra",
          "vel"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s1-u6-zoo",
        "unitId": "ji-g5s1-u6",
        "en": "zoo",
        "zh": "动物园",
        "phonetic": "/zuː/",
        "emoji": "🦁",
        "syllables": [
          "z",
          "oo"
        ],
        "tricky": "oo"
      }
    ]
  },
  {
    "id": "ji-g5s1-u7",
    "edition": "joinin",
    "grade": "g5s1",
    "gradeLabel": "五年级上册",
    "unitLabel": "拓展篇",
    "title": "海边三幕剧",
    "icon": "🪣",
    "themeColor": "#FF9FF3",
    "bossSkin": "boss_dino",
    "bossName": "积木暴龙霸王",
    "sticker": {
      "id": "st-ji-g5s1-u7",
      "name": "剧本小创客",
      "icon": "🪣",
      "desc": "攻克 Join In 五年级上册 拓展篇《海边三幕剧》解锁"
    },
    "words": [
      {
        "id": "ji-g5s1-u7-across",
        "unitId": "ji-g5s1-u7",
        "en": "across",
        "zh": "穿过；横穿",
        "phonetic": "/əˈkrɔːs/",
        "emoji": "🪣",
        "syllables": [
          "acr",
          "oss"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s1-u7-air",
        "unitId": "ji-g5s1-u7",
        "en": "air",
        "zh": "空气；大气",
        "phonetic": "/er/",
        "emoji": "☁️",
        "syllables": [
          "a",
          "ir"
        ],
        "tricky": "air"
      },
      {
        "id": "ji-g5s1-u7-appear",
        "unitId": "ji-g5s1-u7",
        "en": "appear",
        "zh": "出现；显得",
        "phonetic": "/əˈpɪr/",
        "emoji": "🪣",
        "syllables": [
          "app",
          "ear"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s1-u7-beach",
        "unitId": "ji-g5s1-u7",
        "en": "beach",
        "zh": "海滩；湖滨",
        "phonetic": "/biːtʃ/",
        "emoji": "🏝️",
        "syllables": [
          "bea",
          "ch"
        ],
        "tricky": "ea"
      },
      {
        "id": "ji-g5s1-u7-blush",
        "unitId": "ji-g5s1-u7",
        "en": "blush",
        "zh": "脸红",
        "phonetic": "/blʌʃ/",
        "emoji": "🪣",
        "syllables": [
          "blu",
          "sh"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g5s1-u7-bucket",
        "unitId": "ji-g5s1-u7",
        "en": "bucket",
        "zh": "桶；水桶",
        "phonetic": "/ˈbʌkɪt/",
        "emoji": "🪣",
        "syllables": [
          "buck",
          "et"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g5s1-u7-cassette",
        "unitId": "ji-g5s1-u7",
        "en": "cassette",
        "zh": "盒式磁带",
        "phonetic": "/kəˈset/",
        "emoji": "🪣",
        "syllables": [
          "ca",
          "sse",
          "tte"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s1-u7-fall",
        "unitId": "ji-g5s1-u7",
        "en": "fall",
        "zh": "秋天；落下",
        "phonetic": "/fɔːl/",
        "emoji": "🍁",
        "syllables": [
          "fa",
          "ll"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s1-u7-flipper",
        "unitId": "ji-g5s1-u7",
        "en": "flipper",
        "zh": "鳍状肢；鳍",
        "phonetic": "/ˈflɪpər/",
        "emoji": "🪣",
        "syllables": [
          "fl",
          "ip",
          "per"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g5s1-u7-golden",
        "unitId": "ji-g5s1-u7",
        "en": "golden",
        "zh": "金色的；黄金般的",
        "phonetic": "/ˈɡoʊldən/",
        "emoji": "🪣",
        "syllables": [
          "gold",
          "en"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s1-u7-hear",
        "unitId": "ji-g5s1-u7",
        "en": "hear",
        "zh": "听；听见",
        "phonetic": "/hɪr/",
        "emoji": "🪣",
        "syllables": [
          "he",
          "ar"
        ],
        "tricky": "ear"
      },
      {
        "id": "ji-g5s1-u7-kick",
        "unitId": "ji-g5s1-u7",
        "en": "kick",
        "zh": "踢；反冲",
        "phonetic": "/kɪk/",
        "emoji": "🪣",
        "syllables": [
          "ki",
          "ck"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g5s1-u7-laugh",
        "unitId": "ji-g5s1-u7",
        "en": "laugh",
        "zh": "笑；引人发笑的事或人",
        "phonetic": "/læf/",
        "emoji": "😄",
        "syllables": [
          "lau",
          "gh"
        ],
        "tricky": "au"
      },
      {
        "id": "ji-g5s1-u7-lollipop",
        "unitId": "ji-g5s1-u7",
        "en": "lollipop",
        "zh": "棒棒糖",
        "phonetic": "/ˈlɑːlipɑːp/",
        "emoji": "🪣",
        "syllables": [
          "loll",
          "i",
          "pop"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s1-u7-lolly",
        "unitId": "ji-g5s1-u7",
        "en": "lolly",
        "zh": "棒棒糖；钱",
        "phonetic": "/ˈlɑːli/",
        "emoji": "🪣",
        "syllables": [
          "lol",
          "ly"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s1-u7-loud",
        "unitId": "ji-g5s1-u7",
        "en": "loud",
        "zh": "大声的；高声的",
        "phonetic": "/laʊd/",
        "emoji": "🪣",
        "syllables": [
          "lo",
          "ud"
        ],
        "tricky": "ou"
      },
      {
        "id": "ji-g5s1-u7-mask",
        "unitId": "ji-g5s1-u7",
        "en": "mask",
        "zh": "面具；口罩",
        "phonetic": "/mæsk/",
        "emoji": "🪣",
        "syllables": [
          "ma",
          "sk"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s1-u7-meet",
        "unitId": "ji-g5s1-u7",
        "en": "meet",
        "zh": "满足；遇见",
        "phonetic": "/miːt/",
        "emoji": "🪣",
        "syllables": [
          "me",
          "et"
        ],
        "tricky": "ee"
      },
      {
        "id": "ji-g5s1-u7-nintendo",
        "unitId": "ji-g5s1-u7",
        "en": "Nintendo",
        "zh": "任天堂",
        "phonetic": "",
        "emoji": "🪣",
        "syllables": [
          "Ni",
          "nte",
          "ndo"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g5s1-u7-no-problem",
        "unitId": "ji-g5s1-u7",
        "en": "no problem",
        "zh": "没问题",
        "phonetic": "",
        "emoji": "🪣",
        "syllables": [
          "no",
          "pr",
          "ob",
          "lem"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s1-u7-note-pad",
        "unitId": "ji-g5s1-u7",
        "en": "note pad",
        "zh": "便条簿；记事本",
        "phonetic": "",
        "emoji": "🪣",
        "syllables": [
          "no",
          "te",
          "pad"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s1-u7-pretty",
        "unitId": "ji-g5s1-u7",
        "en": "pretty",
        "zh": "漂亮的；相当",
        "phonetic": "/ˈprɪti/",
        "emoji": "🪣",
        "syllables": [
          "pre",
          "tty"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g5s1-u7-princess",
        "unitId": "ji-g5s1-u7",
        "en": "princess",
        "zh": "公主；王妃",
        "phonetic": "/ˈprɪnses/",
        "emoji": "🪣",
        "syllables": [
          "pr",
          "inc",
          "ess"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g5s1-u7-recorder",
        "unitId": "ji-g5s1-u7",
        "en": "recorder",
        "zh": "录音机；记录器",
        "phonetic": "/rɪˈkɔːrdər/",
        "emoji": "🪣",
        "syllables": [
          "re",
          "cord",
          "er"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g5s1-u7-several",
        "unitId": "ji-g5s1-u7",
        "en": "several",
        "zh": "几个的；各自的",
        "phonetic": "/ˈsevrəl/",
        "emoji": "🪣",
        "syllables": [
          "se",
          "ve",
          "ral"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g5s1-u7-snorkel",
        "unitId": "ji-g5s1-u7",
        "en": "snorkel",
        "zh": "通气管；潜艇换气装置",
        "phonetic": "/ˈsnɔːrkl/",
        "emoji": "🪣",
        "syllables": [
          "sn",
          "or",
          "kel"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s1-u7-so",
        "unitId": "ji-g5s1-u7",
        "en": "so",
        "zh": "这么；所以",
        "phonetic": "/soʊ/",
        "emoji": "🪣",
        "syllables": [
          "so"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s1-u7-so-that",
        "unitId": "ji-g5s1-u7",
        "en": "so that",
        "zh": "因此；以便",
        "phonetic": "",
        "emoji": "🪣",
        "syllables": [
          "so",
          "th",
          "at"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s1-u7-sound",
        "unitId": "ji-g5s1-u7",
        "en": "sound",
        "zh": "声音；语音",
        "phonetic": "/saʊnd/",
        "emoji": "🪣",
        "syllables": [
          "sou",
          "nd"
        ],
        "tricky": "ou"
      },
      {
        "id": "ji-g5s1-u7-stage",
        "unitId": "ji-g5s1-u7",
        "en": "stage",
        "zh": "阶段；舞台",
        "phonetic": "/steɪdʒ/",
        "emoji": "🪣",
        "syllables": [
          "sta",
          "ge"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s1-u7-such",
        "unitId": "ji-g5s1-u7",
        "en": "such",
        "zh": "这样的；如此的",
        "phonetic": "/sʌtʃ/",
        "emoji": "🪣",
        "syllables": [
          "su",
          "ch"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g5s1-u7-suddenly",
        "unitId": "ji-g5s1-u7",
        "en": "suddenly",
        "zh": "突然地；忽然",
        "phonetic": "/ˈsʌdənli/",
        "emoji": "🪣",
        "syllables": [
          "su",
          "dde",
          "nly"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g5s1-u7-towel",
        "unitId": "ji-g5s1-u7",
        "en": "towel",
        "zh": "毛巾；手巾",
        "phonetic": "/ˈtaʊəl/",
        "emoji": "🪣",
        "syllables": [
          "to",
          "wel"
        ],
        "tricky": "ow"
      },
      {
        "id": "ji-g5s1-u7-trip",
        "unitId": "ji-g5s1-u7",
        "en": "trip",
        "zh": "旅行",
        "phonetic": "/trɪp/",
        "emoji": "🪣",
        "syllables": [
          "tr",
          "ip"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g5s1-u7-uh-huh",
        "unitId": "ji-g5s1-u7",
        "en": "uh huh",
        "zh": "〔读时带重鼻音〕嗯；啊",
        "phonetic": "/ʌ ˈhʌ/",
        "emoji": "🪣",
        "syllables": [
          "uh",
          "huh"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g5s1-u7-voice",
        "unitId": "ji-g5s1-u7",
        "en": "voice",
        "zh": "声音；嗓音",
        "phonetic": "/vɔɪs/",
        "emoji": "🪣",
        "syllables": [
          "voi",
          "ce"
        ],
        "tricky": "oi"
      },
      {
        "id": "ji-g5s1-u7-want",
        "unitId": "ji-g5s1-u7",
        "en": "want",
        "zh": "需要；缺乏",
        "phonetic": "/wɑːnt/",
        "emoji": "🪣",
        "syllables": [
          "wa",
          "nt"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s1-u7-well",
        "unitId": "ji-g5s1-u7",
        "en": "well",
        "zh": "好；健康",
        "phonetic": "/wel/",
        "emoji": "🪣",
        "syllables": [
          "we",
          "ll"
        ],
        "tricky": "e"
      }
    ]
  },
  {
    "id": "ji-g5s2-u0",
    "edition": "joinin",
    "grade": "g5s2",
    "gradeLabel": "五年级下册",
    "unitLabel": "Starter",
    "title": "字母欢乐谷",
    "icon": "🔤",
    "themeColor": "#F368E0",
    "bossSkin": "boss_dj",
    "bossName": "DJ 墨水大魔王",
    "sticker": {
      "id": "st-ji-g5s2-u0",
      "name": "字母拼写王",
      "icon": "🔤",
      "desc": "攻克 Join In 五年级下册 Starter《字母欢乐谷》解锁"
    },
    "words": [
      {
        "id": "ji-g5s2-u0-alphabet",
        "unitId": "ji-g5s2-u0",
        "en": "alphabet",
        "zh": "字母表",
        "phonetic": "/ˈælfəbet/",
        "emoji": "🔤",
        "syllables": [
          "alp",
          "ha",
          "bet"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s2-u0-enjoy",
        "unitId": "ji-g5s2-u0",
        "en": "enjoy",
        "zh": "欣赏；享受",
        "phonetic": "/ɪnˈdʒɔɪ/",
        "emoji": "🔤",
        "syllables": [
          "enj",
          "oy"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g5s2-u0-everyone",
        "unitId": "ji-g5s2-u0",
        "en": "everyone",
        "zh": "每个人",
        "phonetic": "/ˈevriwʌn/",
        "emoji": "🔤",
        "syllables": [
          "eve",
          "ryo",
          "ne"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g5s2-u0-fun",
        "unitId": "ji-g5s2-u0",
        "en": "fun",
        "zh": "乐趣；玩笑",
        "phonetic": "/fʌn/",
        "emoji": "🔤",
        "syllables": [
          "f",
          "un"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g5s2-u0-head",
        "unitId": "ji-g5s2-u0",
        "en": "head",
        "zh": "头",
        "phonetic": "/hed/",
        "emoji": "😊",
        "syllables": [
          "he",
          "ad"
        ],
        "tricky": "ea"
      },
      {
        "id": "ji-g5s2-u0-hey",
        "unitId": "ji-g5s2-u0",
        "en": "hey",
        "zh": "嘿",
        "phonetic": "/heɪ/",
        "emoji": "🔤",
        "syllables": [
          "h",
          "ey"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g5s2-u0-near",
        "unitId": "ji-g5s2-u0",
        "en": "near",
        "zh": "在……附近",
        "phonetic": "/nɪr/",
        "emoji": "🔤",
        "syllables": [
          "ne",
          "ar"
        ],
        "tricky": "ear"
      },
      {
        "id": "ji-g5s2-u0-notebook",
        "unitId": "ji-g5s2-u0",
        "en": "notebook",
        "zh": "笔记本",
        "phonetic": "/ˈnoʊtbʊk/",
        "emoji": "📖",
        "syllables": [
          "no",
          "te",
          "book"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s2-u0-ping-pong",
        "unitId": "ji-g5s2-u0",
        "en": "ping-pong",
        "zh": "乒乓球",
        "phonetic": "/ˈpɪŋ pɑːŋ/",
        "emoji": "🔤",
        "syllables": [
          "ping-pong"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g5s2-u0-school",
        "unitId": "ji-g5s2-u0",
        "en": "school",
        "zh": "学校",
        "phonetic": "/skuːl/",
        "emoji": "🏫",
        "syllables": [
          "sch",
          "ool"
        ],
        "tricky": "ch"
      },
      {
        "id": "ji-g5s2-u0-shake-hands",
        "unitId": "ji-g5s2-u0",
        "en": "shake hands",
        "zh": "握手",
        "phonetic": "/ʃeɪk hændz/",
        "emoji": "🔤",
        "syllables": [
          "sha",
          "ke",
          "han",
          "ds"
        ],
        "tricky": "sh"
      },
      {
        "id": "ji-g5s2-u0-until",
        "unitId": "ji-g5s2-u0",
        "en": "until",
        "zh": "在…以前；到…为止",
        "phonetic": "/ənˈtɪl/",
        "emoji": "🔤",
        "syllables": [
          "unt",
          "il"
        ],
        "tricky": "u"
      }
    ]
  },
  {
    "id": "ji-g5s2-u1",
    "edition": "joinin",
    "grade": "g5s2",
    "gradeLabel": "五年级下册",
    "unitLabel": "Unit 1",
    "title": "复活节彩蛋",
    "icon": "🐰",
    "themeColor": "#FF9F43",
    "bossSkin": "boss_octo",
    "bossName": "深海章鱼机甲王",
    "sticker": {
      "id": "st-ji-g5s2-u1",
      "name": "彩蛋猎人",
      "icon": "🐰",
      "desc": "攻克 Join In 五年级下册 Unit 1《复活节彩蛋》解锁"
    },
    "words": [
      {
        "id": "ji-g5s2-u1-ask",
        "unitId": "ji-g5s2-u1",
        "en": "ask",
        "zh": "问；询问",
        "phonetic": "/æsk/",
        "emoji": "🐰",
        "syllables": [
          "a",
          "sk"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s2-u1-before",
        "unitId": "ji-g5s2-u1",
        "en": "before",
        "zh": "在……之前",
        "phonetic": "/bɪˈfɔːr/",
        "emoji": "🐰",
        "syllables": [
          "be",
          "fo",
          "re"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g5s2-u1-call",
        "unitId": "ji-g5s2-u1",
        "en": "call",
        "zh": "电话；呼叫",
        "phonetic": "/kɔːl/",
        "emoji": "🐰",
        "syllables": [
          "ca",
          "ll"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s2-u1-cd-rom",
        "unitId": "ji-g5s2-u1",
        "en": "CD-ROM",
        "zh": "只读光盘",
        "phonetic": "",
        "emoji": "💻",
        "syllables": [
          "CD-ROM"
        ],
        "tricky": "O"
      },
      {
        "id": "ji-g5s2-u1-do-shopping",
        "unitId": "ji-g5s2-u1",
        "en": "do shopping",
        "zh": "购物；买东西",
        "phonetic": "",
        "emoji": "🐰",
        "syllables": [
          "do",
          "sh",
          "opp",
          "ing"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s2-u1-easter",
        "unitId": "ji-g5s2-u1",
        "en": "Easter",
        "zh": "复活节",
        "phonetic": "/ˈiːstər/",
        "emoji": "🎉",
        "syllables": [
          "East",
          "er"
        ],
        "tricky": "Ea"
      },
      {
        "id": "ji-g5s2-u1-easter-bunny",
        "unitId": "ji-g5s2-u1",
        "en": "Easter Bunny",
        "zh": "复活节兔子",
        "phonetic": "",
        "emoji": "🐰",
        "syllables": [
          "East",
          "er",
          "Bun",
          "ny"
        ],
        "tricky": "Ea"
      },
      {
        "id": "ji-g5s2-u1-get",
        "unitId": "ji-g5s2-u1",
        "en": "get",
        "zh": "生殖；幼兽",
        "phonetic": "/ɡet/",
        "emoji": "🐰",
        "syllables": [
          "g",
          "et"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g5s2-u1-ill",
        "unitId": "ji-g5s2-u1",
        "en": "ill",
        "zh": "疾病；不幸",
        "phonetic": "/ɪl/",
        "emoji": "🐰",
        "syllables": [
          "i",
          "ll"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g5s2-u1-mobile-phone",
        "unitId": "ji-g5s2-u1",
        "en": "mobile phone",
        "zh": "手机；移动电话",
        "phonetic": "",
        "emoji": "🐰",
        "syllables": [
          "mo",
          "bi",
          "le",
          "pho",
          "ne"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s2-u1-moment",
        "unitId": "ji-g5s2-u1",
        "en": "moment",
        "zh": "片刻；瞬间",
        "phonetic": "/ˈmoʊmənt/",
        "emoji": "🐰",
        "syllables": [
          "mo",
          "ment"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s2-u1-over-there",
        "unitId": "ji-g5s2-u1",
        "en": "over there",
        "zh": "在那边；〔美国〕在欧洲",
        "phonetic": "/ˈəʊvər ðer/",
        "emoji": "🐰",
        "syllables": [
          "ov",
          "er",
          "the",
          "re"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s2-u1-paint",
        "unitId": "ji-g5s2-u1",
        "en": "paint",
        "zh": "油漆；绘画",
        "phonetic": "/peɪnt/",
        "emoji": "✏️",
        "syllables": [
          "pai",
          "nt"
        ],
        "tricky": "ai"
      },
      {
        "id": "ji-g5s2-u1-phone-box",
        "unitId": "ji-g5s2-u1",
        "en": "phone box",
        "zh": "公用电话亭",
        "phonetic": "",
        "emoji": "🐰",
        "syllables": [
          "pho",
          "ne",
          "box"
        ],
        "tricky": "ph"
      },
      {
        "id": "ji-g5s2-u1-phone-call",
        "unitId": "ji-g5s2-u1",
        "en": "phone call",
        "zh": "电话",
        "phonetic": "",
        "emoji": "🐰",
        "syllables": [
          "pho",
          "ne",
          "ca",
          "ll"
        ],
        "tricky": "ph"
      },
      {
        "id": "ji-g5s2-u1-programme",
        "unitId": "ji-g5s2-u1",
        "en": "programme",
        "zh": "计划；规划",
        "phonetic": "/ˈproʊɡræm/",
        "emoji": "🐰",
        "syllables": [
          "pro",
          "gra",
          "mme"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s2-u1-see-you-tomorrow",
        "unitId": "ji-g5s2-u1",
        "en": "see you tomorrow",
        "zh": "明天见；明天再见",
        "phonetic": "",
        "emoji": "🐰",
        "syllables": [
          "see",
          "you",
          "to",
          "morr",
          "ow"
        ],
        "tricky": "ee"
      },
      {
        "id": "ji-g5s2-u1-something",
        "unitId": "ji-g5s2-u1",
        "en": "something",
        "zh": "重要的人；值得重视的事",
        "phonetic": "/ˈsʌmθɪŋ/",
        "emoji": "🐰",
        "syllables": [
          "so",
          "meth",
          "ing"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s2-u1-squirrel",
        "unitId": "ji-g5s2-u1",
        "en": "squirrel",
        "zh": "松鼠；松鼠毛皮",
        "phonetic": "/ˈskwɜːrəl/",
        "emoji": "🐰",
        "syllables": [
          "sq",
          "uir",
          "rel"
        ],
        "tricky": "qu"
      },
      {
        "id": "ji-g5s2-u1-storybook",
        "unitId": "ji-g5s2-u1",
        "en": "storybook",
        "zh": "故事书；小说",
        "phonetic": "/ˈstɔːribʊk/",
        "emoji": "🐰",
        "syllables": [
          "sto",
          "ry",
          "book"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s2-u1-wait-a-moment",
        "unitId": "ji-g5s2-u1",
        "en": "wait a moment",
        "zh": "等一下；等一会儿",
        "phonetic": "",
        "emoji": "🐰",
        "syllables": [
          "wa",
          "it",
          "a",
          "mo",
          "ment"
        ],
        "tricky": "ai"
      },
      {
        "id": "ji-g5s2-u1-website",
        "unitId": "ji-g5s2-u1",
        "en": "website",
        "zh": "网站",
        "phonetic": "/ˈwebsaɪt/",
        "emoji": "🐰",
        "syllables": [
          "webs",
          "i",
          "te"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g5s2-u1-work",
        "unitId": "ji-g5s2-u1",
        "en": "work",
        "zh": "工作",
        "phonetic": "/wɜːrk/",
        "emoji": "🐰",
        "syllables": [
          "wo",
          "rk"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s2-u1-wrong",
        "unitId": "ji-g5s2-u1",
        "en": "wrong",
        "zh": "坏事；不公正",
        "phonetic": "/rɔːŋ/",
        "emoji": "🐰",
        "syllables": [
          "wro",
          "ng"
        ],
        "tricky": "o"
      }
    ]
  },
  {
    "id": "ji-g5s2-u2",
    "edition": "joinin",
    "grade": "g5s2",
    "gradeLabel": "五年级下册",
    "unitLabel": "Unit 2",
    "title": "北极冰川行",
    "icon": "❄️",
    "themeColor": "#54A0FF",
    "bossSkin": "boss_dino",
    "bossName": "积木暴龙霸王",
    "sticker": {
      "id": "st-ji-g5s2-u2",
      "name": "极地探险队",
      "icon": "❄️",
      "desc": "攻克 Join In 五年级下册 Unit 2《北极冰川行》解锁"
    },
    "words": [
      {
        "id": "ji-g5s2-u2-arctic",
        "unitId": "ji-g5s2-u2",
        "en": "Arctic",
        "zh": "北极；北极的",
        "phonetic": "/ˈɑːrktɪk/",
        "emoji": "❄️",
        "syllables": [
          "Arc",
          "tic"
        ],
        "tricky": "A"
      },
      {
        "id": "ji-g5s2-u2-come-to-a-stop",
        "unitId": "ji-g5s2-u2",
        "en": "come to a stop",
        "zh": "停下来",
        "phonetic": "",
        "emoji": "❄️",
        "syllables": [
          "co",
          "me",
          "to",
          "a",
          "st",
          "op"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s2-u2-early",
        "unitId": "ji-g5s2-u2",
        "en": "early",
        "zh": "早期的；早熟的",
        "phonetic": "/ˈɜːrli/",
        "emoji": "❄️",
        "syllables": [
          "ear",
          "ly"
        ],
        "tricky": "ear"
      },
      {
        "id": "ji-g5s2-u2-earth",
        "unitId": "ji-g5s2-u2",
        "en": "earth",
        "zh": "地球；泥土",
        "phonetic": "/ɜːrθ/",
        "emoji": "❄️",
        "syllables": [
          "ear",
          "th"
        ],
        "tricky": "ear"
      },
      {
        "id": "ji-g5s2-u2-fishing",
        "unitId": "ji-g5s2-u2",
        "en": "fishing",
        "zh": "渔业；捕鱼",
        "phonetic": "/ˈfɪʃɪŋ/",
        "emoji": "❄️",
        "syllables": [
          "fi",
          "sh",
          "ing"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g5s2-u2-go-fishing",
        "unitId": "ji-g5s2-u2",
        "en": "go fishing",
        "zh": "去钓鱼",
        "phonetic": "",
        "emoji": "🏃",
        "syllables": [
          "go",
          "fi",
          "sh",
          "ing"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s2-u2-grandad",
        "unitId": "ji-g5s2-u2",
        "en": "grandad",
        "zh": "爷爷；外公",
        "phonetic": "/ˈɡrændæd/",
        "emoji": "👨‍👩‍👧",
        "syllables": [
          "gr",
          "an",
          "dad"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s2-u2-grandma",
        "unitId": "ji-g5s2-u2",
        "en": "grandma",
        "zh": "奶奶；外婆",
        "phonetic": "/ˈɡrænmɑː/",
        "emoji": "👨‍👩‍👧",
        "syllables": [
          "gr",
          "an",
          "dma"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s2-u2-grandpa",
        "unitId": "ji-g5s2-u2",
        "en": "grandpa",
        "zh": "爷爷；外公",
        "phonetic": "/ˈɡrænpɑː/",
        "emoji": "❄️",
        "syllables": [
          "gr",
          "an",
          "dpa"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s2-u2-hare",
        "unitId": "ji-g5s2-u2",
        "en": "hare",
        "zh": "野兔",
        "phonetic": "/her/",
        "emoji": "❄️",
        "syllables": [
          "ha",
          "re"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s2-u2-hill",
        "unitId": "ji-g5s2-u2",
        "en": "hill",
        "zh": "小山；丘陵",
        "phonetic": "/hɪl/",
        "emoji": "⛺",
        "syllables": [
          "hi",
          "ll"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g5s2-u2-ice",
        "unitId": "ji-g5s2-u2",
        "en": "ice",
        "zh": "冰；冰淇淋",
        "phonetic": "/aɪs/",
        "emoji": "❄️",
        "syllables": [
          "i",
          "ce"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g5s2-u2-lake",
        "unitId": "ji-g5s2-u2",
        "en": "lake",
        "zh": "湖",
        "phonetic": "/leɪk/",
        "emoji": "🏝️",
        "syllables": [
          "la",
          "ke"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s2-u2-north-pole",
        "unitId": "ji-g5s2-u2",
        "en": "North Pole",
        "zh": "北极",
        "phonetic": "",
        "emoji": "❄️",
        "syllables": [
          "Nor",
          "th",
          "Po",
          "le"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s2-u2-polar-bear",
        "unitId": "ji-g5s2-u2",
        "en": "polar bear",
        "zh": "北极熊；白熊",
        "phonetic": "",
        "emoji": "🐻",
        "syllables": [
          "po",
          "lar",
          "be",
          "ar"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s2-u2-pull",
        "unitId": "ji-g5s2-u2",
        "en": "pull",
        "zh": "拉；拉绳",
        "phonetic": "/pʊl/",
        "emoji": "❄️",
        "syllables": [
          "pu",
          "ll"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g5s2-u2-seal",
        "unitId": "ji-g5s2-u2",
        "en": "seal",
        "zh": "密封；印章",
        "phonetic": "/siːl/",
        "emoji": "❄️",
        "syllables": [
          "se",
          "al"
        ],
        "tricky": "ea"
      },
      {
        "id": "ji-g5s2-u2-shopping-mall",
        "unitId": "ji-g5s2-u2",
        "en": "shopping mall",
        "zh": "商业区林荫路",
        "phonetic": "",
        "emoji": "❄️",
        "syllables": [
          "sh",
          "opp",
          "ing",
          "ma",
          "ll"
        ],
        "tricky": "sh"
      },
      {
        "id": "ji-g5s2-u2-snow",
        "unitId": "ji-g5s2-u2",
        "en": "snow",
        "zh": "雪；积雪",
        "phonetic": "/snoʊ/",
        "emoji": "❄️",
        "syllables": [
          "sn",
          "ow"
        ],
        "tricky": "ow"
      },
      {
        "id": "ji-g5s2-u2-south-pole",
        "unitId": "ji-g5s2-u2",
        "en": "South Pole",
        "zh": "南极",
        "phonetic": "",
        "emoji": "❄️",
        "syllables": [
          "Sou",
          "th",
          "Po",
          "le"
        ],
        "tricky": "ou"
      },
      {
        "id": "ji-g5s2-u2-will",
        "unitId": "ji-g5s2-u2",
        "en": "will",
        "zh": "意志；决心",
        "phonetic": "/wɪl/",
        "emoji": "❄️",
        "syllables": [
          "wi",
          "ll"
        ],
        "tricky": "i"
      }
    ]
  },
  {
    "id": "ji-g5s2-u3",
    "edition": "joinin",
    "grade": "g5s2",
    "gradeLabel": "五年级下册",
    "unitLabel": "Unit 3",
    "title": "电影大百科",
    "icon": "🐼",
    "themeColor": "#10AC84",
    "bossSkin": "boss_dj",
    "bossName": "DJ 墨水大魔王",
    "sticker": {
      "id": "st-ji-g5s2-u3",
      "name": "影迷小博士",
      "icon": "🐼",
      "desc": "攻克 Join In 五年级下册 Unit 3《电影大百科》解锁"
    },
    "words": [
      {
        "id": "ji-g5s2-u3-call",
        "unitId": "ji-g5s2-u3",
        "en": "call",
        "zh": "电话；呼叫",
        "phonetic": "/kɔːl/",
        "emoji": "🐼",
        "syllables": [
          "ca",
          "ll"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s2-u3-detective",
        "unitId": "ji-g5s2-u3",
        "en": "detective",
        "zh": "侦探",
        "phonetic": "/dɪˈtektɪv/",
        "emoji": "🐼",
        "syllables": [
          "de",
          "tect",
          "ive"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g5s2-u3-different",
        "unitId": "ji-g5s2-u3",
        "en": "different",
        "zh": "不同的；个别的",
        "phonetic": "/ˈdɪfrənt/",
        "emoji": "🐼",
        "syllables": [
          "diff",
          "e",
          "rent"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g5s2-u3-interesting",
        "unitId": "ji-g5s2-u3",
        "en": "interesting",
        "zh": "有趣的；引起兴趣的",
        "phonetic": "/ˈɪntrəstɪŋ/",
        "emoji": "🐼",
        "syllables": [
          "int",
          "erest",
          "ing"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g5s2-u3-kung-fu-panda",
        "unitId": "ji-g5s2-u3",
        "en": "Kung Fu Panda",
        "zh": "功夫熊猫(电影)",
        "phonetic": "",
        "emoji": "🐼",
        "syllables": [
          "Ku",
          "ng",
          "Fu",
          "Pan",
          "da"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g5s2-u3-nature",
        "unitId": "ji-g5s2-u3",
        "en": "nature",
        "zh": "大自然",
        "phonetic": "/ˈneɪtʃər/",
        "emoji": "🐼",
        "syllables": [
          "na",
          "tu",
          "re"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s2-u3-only",
        "unitId": "ji-g5s2-u3",
        "en": "only",
        "zh": "仅仅；只有",
        "phonetic": "/ˈoʊnli/",
        "emoji": "🐼",
        "syllables": [
          "on",
          "ly"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s2-u3-romantic",
        "unitId": "ji-g5s2-u3",
        "en": "romantic",
        "zh": "浪漫的",
        "phonetic": "/roʊˈmæntɪk/",
        "emoji": "🐼",
        "syllables": [
          "ro",
          "mant",
          "ic"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s2-u3-science-fiction",
        "unitId": "ji-g5s2-u3",
        "en": "science fiction",
        "zh": "科幻小说；科幻电影",
        "phonetic": "/ˌsaɪəns ˈfɪkʃn/",
        "emoji": "🤖",
        "syllables": [
          "sc",
          "ie",
          "nce",
          "fi",
          "ct",
          "ion"
        ],
        "tricky": "ie"
      },
      {
        "id": "ji-g5s2-u3-star",
        "unitId": "ji-g5s2-u3",
        "en": "star",
        "zh": "星星；明星",
        "phonetic": "/stɑːr/",
        "emoji": "⭐",
        "syllables": [
          "st",
          "ar"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s2-u3-sweet",
        "unitId": "ji-g5s2-u3",
        "en": "sweet",
        "zh": "糖果；乐趣",
        "phonetic": "/swiːt/",
        "emoji": "🍬",
        "syllables": [
          "swe",
          "et"
        ],
        "tricky": "ee"
      },
      {
        "id": "ji-g5s2-u3-television",
        "unitId": "ji-g5s2-u3",
        "en": "television",
        "zh": "电视；电视机",
        "phonetic": "/ˈtelɪvɪʒn/",
        "emoji": "🐼",
        "syllables": [
          "te",
          "le",
          "vision"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g5s2-u3-telly",
        "unitId": "ji-g5s2-u3",
        "en": "telly",
        "zh": "电视",
        "phonetic": "/ˈteli/",
        "emoji": "🐼",
        "syllables": [
          "tel",
          "ly"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g5s2-u3-thousand",
        "unitId": "ji-g5s2-u3",
        "en": "thousand",
        "zh": "一千；一千个",
        "phonetic": "/ˈθaʊz(ə)nd/",
        "emoji": "🐼",
        "syllables": [
          "th",
          "ous",
          "and"
        ],
        "tricky": "th"
      },
      {
        "id": "ji-g5s2-u3-true",
        "unitId": "ji-g5s2-u3",
        "en": "true",
        "zh": "真实；准确",
        "phonetic": "/truː/",
        "emoji": "🐼",
        "syllables": [
          "tr",
          "ue"
        ],
        "tricky": "ue"
      },
      {
        "id": "ji-g5s2-u3-usually",
        "unitId": "ji-g5s2-u3",
        "en": "usually",
        "zh": "通常；经常",
        "phonetic": "/ˈjuːʒuəli/",
        "emoji": "🐼",
        "syllables": [
          "us",
          "ua",
          "lly"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g5s2-u3-want",
        "unitId": "ji-g5s2-u3",
        "en": "want",
        "zh": "需要；缺乏",
        "phonetic": "/wɑːnt/",
        "emoji": "🐼",
        "syllables": [
          "wa",
          "nt"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s2-u3-while",
        "unitId": "ji-g5s2-u3",
        "en": "while",
        "zh": "虽然；然而",
        "phonetic": "/waɪl/",
        "emoji": "🐼",
        "syllables": [
          "whi",
          "le"
        ],
        "tricky": "wh"
      }
    ]
  },
  {
    "id": "ji-g5s2-u4",
    "edition": "joinin",
    "grade": "g5s2",
    "gradeLabel": "五年级下册",
    "unitLabel": "Unit 4",
    "title": "街区指路牌",
    "icon": "🚏",
    "themeColor": "#FF6B6B",
    "bossSkin": "boss_octo",
    "bossName": "深海章鱼机甲王",
    "sticker": {
      "id": "st-ji-g5s2-u4",
      "name": "街区向导官",
      "icon": "🚏",
      "desc": "攻克 Join In 五年级下册 Unit 4《街区指路牌》解锁"
    },
    "words": [
      {
        "id": "ji-g5s2-u4-ahead",
        "unitId": "ji-g5s2-u4",
        "en": "ahead",
        "zh": "向前；在前的",
        "phonetic": "/əˈhed/",
        "emoji": "🚏",
        "syllables": [
          "ahe",
          "ad"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s2-u4-beside",
        "unitId": "ji-g5s2-u4",
        "en": "beside",
        "zh": "在……旁边",
        "phonetic": "/bɪˈsaɪd/",
        "emoji": "🚏",
        "syllables": [
          "be",
          "si",
          "de"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g5s2-u4-bus-stop",
        "unitId": "ji-g5s2-u4",
        "en": "bus stop",
        "zh": "公交车站",
        "phonetic": "",
        "emoji": "🚌",
        "syllables": [
          "bus",
          "st",
          "op"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g5s2-u4-church",
        "unitId": "ji-g5s2-u4",
        "en": "church",
        "zh": "教堂",
        "phonetic": "/tʃɜːrtʃ/",
        "emoji": "🏰",
        "syllables": [
          "chu",
          "rch"
        ],
        "tricky": "ch"
      },
      {
        "id": "ji-g5s2-u4-excuse-me",
        "unitId": "ji-g5s2-u4",
        "en": "excuse me",
        "zh": "打扰一下",
        "phonetic": "/ɪkˈskjuːz mi/",
        "emoji": "🚏",
        "syllables": [
          "exc",
          "u",
          "se",
          "me"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g5s2-u4-hospital",
        "unitId": "ji-g5s2-u4",
        "en": "hospital",
        "zh": "医院",
        "phonetic": "/ˈhɑːspɪtl/",
        "emoji": "🩺",
        "syllables": [
          "hosp",
          "i",
          "tal"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s2-u4-just",
        "unitId": "ji-g5s2-u4",
        "en": "just",
        "zh": "刚才；只是",
        "phonetic": "/dʒʌst/",
        "emoji": "🚏",
        "syllables": [
          "ju",
          "st"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g5s2-u4-late",
        "unitId": "ji-g5s2-u4",
        "en": "late",
        "zh": "晚的；迟的",
        "phonetic": "/leɪt/",
        "emoji": "🚏",
        "syllables": [
          "la",
          "te"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s2-u4-left",
        "unitId": "ji-g5s2-u4",
        "en": "left",
        "zh": "左；离开(过去式)",
        "phonetic": "/left/",
        "emoji": "🚏",
        "syllables": [
          "le",
          "ft"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g5s2-u4-museum",
        "unitId": "ji-g5s2-u4",
        "en": "museum",
        "zh": "博物馆",
        "phonetic": "/mjuˈziːəm/",
        "emoji": "🏰",
        "syllables": [
          "mu",
          "seum"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g5s2-u4-neighbour",
        "unitId": "ji-g5s2-u4",
        "en": "neighbour",
        "zh": "邻居",
        "phonetic": "/ˈneɪbər/",
        "emoji": "🚏",
        "syllables": [
          "nei",
          "ghb",
          "our"
        ],
        "tricky": "ei"
      },
      {
        "id": "ji-g5s2-u4-next",
        "unitId": "ji-g5s2-u4",
        "en": "next",
        "zh": "然后；下次",
        "phonetic": "/nekst/",
        "emoji": "🚏",
        "syllables": [
          "ne",
          "xt"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g5s2-u4-next-to",
        "unitId": "ji-g5s2-u4",
        "en": "next to",
        "zh": "紧挨着；在……旁",
        "phonetic": "",
        "emoji": "🚏",
        "syllables": [
          "ne",
          "xt",
          "to"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g5s2-u4-on",
        "unitId": "ji-g5s2-u4",
        "en": "on",
        "zh": "在……上",
        "phonetic": "/ɑːn/",
        "emoji": "🚏",
        "syllables": [
          "on"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s2-u4-opposite",
        "unitId": "ji-g5s2-u4",
        "en": "opposite",
        "zh": "相反的；对面的",
        "phonetic": "/ˈɑːpəzɪt/",
        "emoji": "🚏",
        "syllables": [
          "opp",
          "osi",
          "te"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s2-u4-past",
        "unitId": "ji-g5s2-u4",
        "en": "past",
        "zh": "过去；往事",
        "phonetic": "/pæst/",
        "emoji": "🚏",
        "syllables": [
          "pa",
          "st"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s2-u4-police-station",
        "unitId": "ji-g5s2-u4",
        "en": "police station",
        "zh": "警察局；派出所",
        "phonetic": "/pəˈliːs steɪʃn/",
        "emoji": "👮",
        "syllables": [
          "po",
          "li",
          "ce",
          "st",
          "at",
          "ion"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s2-u4-post-office",
        "unitId": "ji-g5s2-u4",
        "en": "post office",
        "zh": "邮局",
        "phonetic": "/ˈpost ɔfɪs/",
        "emoji": "🚏",
        "syllables": [
          "po",
          "st",
          "off",
          "i",
          "ce"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s2-u4-right",
        "unitId": "ji-g5s2-u4",
        "en": "right",
        "zh": "右；正确的",
        "phonetic": "/raɪt/",
        "emoji": "🚏",
        "syllables": [
          "rig",
          "ht"
        ],
        "tricky": "igh"
      },
      {
        "id": "ji-g5s2-u4-side",
        "unitId": "ji-g5s2-u4",
        "en": "side",
        "zh": "方面；侧面",
        "phonetic": "/saɪd/",
        "emoji": "🚏",
        "syllables": [
          "si",
          "de"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g5s2-u4-straight",
        "unitId": "ji-g5s2-u4",
        "en": "straight",
        "zh": "笔直地",
        "phonetic": "/streɪt/",
        "emoji": "🚏",
        "syllables": [
          "st",
          "rai",
          "ght"
        ],
        "tricky": "ai"
      },
      {
        "id": "ji-g5s2-u4-tell",
        "unitId": "ji-g5s2-u4",
        "en": "tell",
        "zh": "告诉；说",
        "phonetic": "/tel/",
        "emoji": "🚏",
        "syllables": [
          "te",
          "ll"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g5s2-u4-tourist-office",
        "unitId": "ji-g5s2-u4",
        "en": "tourist office",
        "zh": "旅游信息中心；旅游咨询处",
        "phonetic": "",
        "emoji": "🚏",
        "syllables": [
          "to",
          "ur",
          "ist",
          "off",
          "i",
          "ce"
        ],
        "tricky": "our"
      },
      {
        "id": "ji-g5s2-u4-town",
        "unitId": "ji-g5s2-u4",
        "en": "town",
        "zh": "城镇；市镇",
        "phonetic": "/taʊn/",
        "emoji": "🚏",
        "syllables": [
          "to",
          "wn"
        ],
        "tricky": "ow"
      },
      {
        "id": "ji-g5s2-u4-train-station",
        "unitId": "ji-g5s2-u4",
        "en": "train station",
        "zh": "火车站",
        "phonetic": "/treɪn ˈsteɪʃn/",
        "emoji": "🚆",
        "syllables": [
          "tra",
          "in",
          "st",
          "at",
          "ion"
        ],
        "tricky": "ai"
      }
    ]
  },
  {
    "id": "ji-g5s2-u5",
    "edition": "joinin",
    "grade": "g5s2",
    "gradeLabel": "五年级下册",
    "unitLabel": "Unit 5",
    "title": "英雄城市行",
    "icon": "⛵",
    "themeColor": "#A55EEA",
    "bossSkin": "boss_dino",
    "bossName": "积木暴龙霸王",
    "sticker": {
      "id": "st-ji-g5s2-u5",
      "name": "城市守护星",
      "icon": "⛵",
      "desc": "攻克 Join In 五年级下册 Unit 5《英雄城市行》解锁"
    },
    "words": [
      {
        "id": "ji-g5s2-u5-baby",
        "unitId": "ji-g5s2-u5",
        "en": "baby",
        "zh": "婴儿；婴孩",
        "phonetic": "/ˈbeɪbi/",
        "emoji": "👨‍👩‍👧",
        "syllables": [
          "ba",
          "by"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s2-u5-badly",
        "unitId": "ji-g5s2-u5",
        "en": "badly",
        "zh": "严重地；糟糕地",
        "phonetic": "/ˈbædli/",
        "emoji": "⛵",
        "syllables": [
          "bad",
          "ly"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s2-u5-blood",
        "unitId": "ji-g5s2-u5",
        "en": "blood",
        "zh": "血；血液",
        "phonetic": "/blʌd/",
        "emoji": "⛵",
        "syllables": [
          "blo",
          "od"
        ],
        "tricky": "oo"
      },
      {
        "id": "ji-g5s2-u5-boat",
        "unitId": "ji-g5s2-u5",
        "en": "boat",
        "zh": "小船；轮船",
        "phonetic": "/boʊt/",
        "emoji": "⛵",
        "syllables": [
          "bo",
          "at"
        ],
        "tricky": "oa"
      },
      {
        "id": "ji-g5s2-u5-call",
        "unitId": "ji-g5s2-u5",
        "en": "call",
        "zh": "电话；呼叫",
        "phonetic": "/kɔːl/",
        "emoji": "⛵",
        "syllables": [
          "ca",
          "ll"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s2-u5-children-s-day",
        "unitId": "ji-g5s2-u5",
        "en": "Children's Day",
        "zh": "儿童节",
        "phonetic": "",
        "emoji": "📅",
        "syllables": [
          "Children's",
          "Day"
        ],
        "tricky": "Ch"
      },
      {
        "id": "ji-g5s2-u5-city",
        "unitId": "ji-g5s2-u5",
        "en": "city",
        "zh": "城市；都市",
        "phonetic": "/ˈsɪti/",
        "emoji": "🌍",
        "syllables": [
          "ci",
          "ty"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g5s2-u5-clear",
        "unitId": "ji-g5s2-u5",
        "en": "clear",
        "zh": "清除；空隙",
        "phonetic": "/klɪr/",
        "emoji": "⛵",
        "syllables": [
          "cle",
          "ar"
        ],
        "tricky": "ear"
      },
      {
        "id": "ji-g5s2-u5-close",
        "unitId": "ji-g5s2-u5",
        "en": "close",
        "zh": "结束；紧密的",
        "phonetic": "/kloʊz/",
        "emoji": "⛵",
        "syllables": [
          "clo",
          "se"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s2-u5-cloudy",
        "unitId": "ji-g5s2-u5",
        "en": "cloudy",
        "zh": "多云的；阴天的",
        "phonetic": "/ˈklaʊdi/",
        "emoji": "☁️",
        "syllables": [
          "clou",
          "dy"
        ],
        "tricky": "ou"
      },
      {
        "id": "ji-g5s2-u5-come-along",
        "unitId": "ji-g5s2-u5",
        "en": "come along",
        "zh": "进步；同意",
        "phonetic": "",
        "emoji": "⛵",
        "syllables": [
          "co",
          "me",
          "alo",
          "ng"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s2-u5-fine",
        "unitId": "ji-g5s2-u5",
        "en": "fine",
        "zh": "好的；晴朗的",
        "phonetic": "/faɪn/",
        "emoji": "⛵",
        "syllables": [
          "fi",
          "ne"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g5s2-u5-hurt",
        "unitId": "ji-g5s2-u5",
        "en": "hurt",
        "zh": "痛苦；危害",
        "phonetic": "/hɜːrt/",
        "emoji": "🩺",
        "syllables": [
          "hu",
          "rt"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g5s2-u5-island",
        "unitId": "ji-g5s2-u5",
        "en": "island",
        "zh": "岛屿",
        "phonetic": "/ˈaɪlənd/",
        "emoji": "🏝️",
        "syllables": [
          "isl",
          "and"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g5s2-u5-jet-ski",
        "unitId": "ji-g5s2-u5",
        "en": "jet-ski",
        "zh": "水上摩托车",
        "phonetic": "",
        "emoji": "⛵",
        "syllables": [
          "jet-ski"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g5s2-u5-most",
        "unitId": "ji-g5s2-u5",
        "en": "most",
        "zh": "最多的",
        "phonetic": "/moʊst/",
        "emoji": "⛵",
        "syllables": [
          "mo",
          "st"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s2-u5-nearby",
        "unitId": "ji-g5s2-u5",
        "en": "nearby",
        "zh": "附近的；邻近的",
        "phonetic": "/ˌnɪrˈbaɪ/",
        "emoji": "⛵",
        "syllables": [
          "nea",
          "rby"
        ],
        "tricky": "ear"
      },
      {
        "id": "ji-g5s2-u5-pass-by",
        "unitId": "ji-g5s2-u5",
        "en": "pass by",
        "zh": "经过；不过问",
        "phonetic": "/pæs baɪ/",
        "emoji": "⛵",
        "syllables": [
          "pa",
          "ss",
          "by"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s2-u5-rain",
        "unitId": "ji-g5s2-u5",
        "en": "rain",
        "zh": "雨；下雨",
        "phonetic": "/reɪn/",
        "emoji": "☔",
        "syllables": [
          "ra",
          "in"
        ],
        "tricky": "ai"
      },
      {
        "id": "ji-g5s2-u5-rock",
        "unitId": "ji-g5s2-u5",
        "en": "rock",
        "zh": "岩石；摇滚乐",
        "phonetic": "/rɑːk/",
        "emoji": "⛵",
        "syllables": [
          "ro",
          "ck"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s2-u5-sand",
        "unitId": "ji-g5s2-u5",
        "en": "sand",
        "zh": "沙；沙地",
        "phonetic": "/sænd/",
        "emoji": "🏝️",
        "syllables": [
          "sa",
          "nd"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s2-u5-snorkel",
        "unitId": "ji-g5s2-u5",
        "en": "snorkel",
        "zh": "通气管；潜艇换气装置",
        "phonetic": "/ˈsnɔːrkl/",
        "emoji": "⛵",
        "syllables": [
          "sn",
          "or",
          "kel"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s2-u5-snorkelling",
        "unitId": "ji-g5s2-u5",
        "en": "snorkelling",
        "zh": "使用水下呼吸管潜游；浮潜",
        "phonetic": "/ˈsnɔːrkəlɪŋ/",
        "emoji": "⛵",
        "syllables": [
          "snork",
          "ell",
          "ing"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s2-u5-starfish",
        "unitId": "ji-g5s2-u5",
        "en": "starfish",
        "zh": "海星",
        "phonetic": "/ˈstɑːrfɪʃ/",
        "emoji": "⛵",
        "syllables": [
          "st",
          "arf",
          "ish"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s2-u5-sun",
        "unitId": "ji-g5s2-u5",
        "en": "sun",
        "zh": "太阳；使晒",
        "phonetic": "/sʌn/",
        "emoji": "☀️",
        "syllables": [
          "s",
          "un"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g5s2-u5-sunny",
        "unitId": "ji-g5s2-u5",
        "en": "sunny",
        "zh": "阳光充足的；和煦的",
        "phonetic": "/ˈsʌni/",
        "emoji": "☀️",
        "syllables": [
          "sun",
          "ny"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g5s2-u5-too",
        "unitId": "ji-g5s2-u5",
        "en": "too",
        "zh": "也；太",
        "phonetic": "/tuː/",
        "emoji": "⛵",
        "syllables": [
          "t",
          "oo"
        ],
        "tricky": "oo"
      },
      {
        "id": "ji-g5s2-u5-tourist",
        "unitId": "ji-g5s2-u5",
        "en": "tourist",
        "zh": "旅行者；观光客",
        "phonetic": "/ˈtʊrɪst/",
        "emoji": "⛵",
        "syllables": [
          "to",
          "ur",
          "ist"
        ],
        "tricky": "our"
      },
      {
        "id": "ji-g5s2-u5-windy",
        "unitId": "ji-g5s2-u5",
        "en": "windy",
        "zh": "多风的；有风的",
        "phonetic": "/ˈwɪndi/",
        "emoji": "🍁",
        "syllables": [
          "win",
          "dy"
        ],
        "tricky": "i"
      }
    ]
  },
  {
    "id": "ji-g5s2-u6",
    "edition": "joinin",
    "grade": "g5s2",
    "gradeLabel": "五年级下册",
    "unitLabel": "Unit 6",
    "title": "勇敢大闯关",
    "icon": "🧭",
    "themeColor": "#00D2D3",
    "bossSkin": "boss_dj",
    "bossName": "DJ 墨水大魔王",
    "sticker": {
      "id": "st-ji-g5s2-u6",
      "name": "无畏大冒险",
      "icon": "🧭",
      "desc": "攻克 Join In 五年级下册 Unit 6《勇敢大闯关》解锁"
    },
    "words": [
      {
        "id": "ji-g5s2-u6-adventure",
        "unitId": "ji-g5s2-u6",
        "en": "adventure",
        "zh": "冒险；冒险精神",
        "phonetic": "/ədˈventʃər/",
        "emoji": "🧭",
        "syllables": [
          "adv",
          "ent",
          "ure"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s2-u6-afraid",
        "unitId": "ji-g5s2-u6",
        "en": "afraid",
        "zh": "害怕的；恐怕",
        "phonetic": "/əˈfreɪd/",
        "emoji": "😯",
        "syllables": [
          "afr",
          "aid"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s2-u6-age",
        "unitId": "ji-g5s2-u6",
        "en": "age",
        "zh": "年龄；时代",
        "phonetic": "/eɪdʒ/",
        "emoji": "🧭",
        "syllables": [
          "a",
          "ge"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s2-u6-ago",
        "unitId": "ji-g5s2-u6",
        "en": "ago",
        "zh": "以前的；过去的",
        "phonetic": "/əˈɡoʊ/",
        "emoji": "🧭",
        "syllables": [
          "a",
          "go"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s2-u6-alone",
        "unitId": "ji-g5s2-u6",
        "en": "alone",
        "zh": "独自的；单独的",
        "phonetic": "/əˈloʊn/",
        "emoji": "🧭",
        "syllables": [
          "alo",
          "ne"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s2-u6-bank",
        "unitId": "ji-g5s2-u6",
        "en": "bank",
        "zh": "银行；河岸",
        "phonetic": "/bæŋk/",
        "emoji": "🧭",
        "syllables": [
          "ba",
          "nk"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s2-u6-be-afraid-of",
        "unitId": "ji-g5s2-u6",
        "en": "be afraid of",
        "zh": "害怕",
        "phonetic": "",
        "emoji": "😯",
        "syllables": [
          "be",
          "afr",
          "aid",
          "of"
        ],
        "tricky": "ea"
      },
      {
        "id": "ji-g5s2-u6-boot",
        "unitId": "ji-g5s2-u6",
        "en": "boot",
        "zh": "靴子",
        "phonetic": "/buːt/",
        "emoji": "👟",
        "syllables": [
          "bo",
          "ot"
        ],
        "tricky": "oo"
      },
      {
        "id": "ji-g5s2-u6-born-to",
        "unitId": "ji-g5s2-u6",
        "en": "born to",
        "zh": "生来就；由•••所生",
        "phonetic": "",
        "emoji": "🧭",
        "syllables": [
          "bo",
          "rn",
          "to"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s2-u6-cactus",
        "unitId": "ji-g5s2-u6",
        "en": "cactus",
        "zh": "仙人掌",
        "phonetic": "/ˈkæktəs/",
        "emoji": "🧭",
        "syllables": [
          "cact",
          "us"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s2-u6-coat",
        "unitId": "ji-g5s2-u6",
        "en": "coat",
        "zh": "外套；大衣",
        "phonetic": "/koʊt/",
        "emoji": "👕",
        "syllables": [
          "co",
          "at"
        ],
        "tricky": "oa"
      },
      {
        "id": "ji-g5s2-u6-cowboy-hat",
        "unitId": "ji-g5s2-u6",
        "en": "cowboy hat",
        "zh": "牛仔帽",
        "phonetic": "/ˈkaʊbɔɪ hæt/",
        "emoji": "🧢",
        "syllables": [
          "cowb",
          "oy",
          "hat"
        ],
        "tricky": "ow"
      },
      {
        "id": "ji-g5s2-u6-dark",
        "unitId": "ji-g5s2-u6",
        "en": "dark",
        "zh": "黑暗的；深色的",
        "phonetic": "/dɑːrk/",
        "emoji": "🧭",
        "syllables": [
          "da",
          "rk"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s2-u6-good-at",
        "unitId": "ji-g5s2-u6",
        "en": "good at",
        "zh": "擅长；一清二楚",
        "phonetic": "",
        "emoji": "🧭",
        "syllables": [
          "go",
          "od",
          "at"
        ],
        "tricky": "oo"
      },
      {
        "id": "ji-g5s2-u6-ground",
        "unitId": "ji-g5s2-u6",
        "en": "ground",
        "zh": "地面；土地",
        "phonetic": "/ɡraʊnd/",
        "emoji": "🧭",
        "syllables": [
          "gro",
          "und"
        ],
        "tricky": "ou"
      },
      {
        "id": "ji-g5s2-u6-hands-up",
        "unitId": "ji-g5s2-u6",
        "en": "Hands up!",
        "zh": "举起手来！",
        "phonetic": "",
        "emoji": "🧭",
        "syllables": [
          "Han",
          "ds",
          "up!"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s2-u6-hero",
        "unitId": "ji-g5s2-u6",
        "en": "hero",
        "zh": "英雄；男主角",
        "phonetic": "/ˈhɪroʊˌˈhiːroʊ/",
        "emoji": "🧭",
        "syllables": [
          "he",
          "ro"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g5s2-u6-horror-film",
        "unitId": "ji-g5s2-u6",
        "en": "horror film",
        "zh": "【影视】恐怖电影",
        "phonetic": "",
        "emoji": "🎬",
        "syllables": [
          "horr",
          "or",
          "fi",
          "lm"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s2-u6-hot",
        "unitId": "ji-g5s2-u6",
        "en": "hot",
        "zh": "热的；辣的",
        "phonetic": "/hɑːt/",
        "emoji": "☀️",
        "syllables": [
          "h",
          "ot"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s2-u6-last",
        "unitId": "ji-g5s2-u6",
        "en": "last",
        "zh": "末尾；最后",
        "phonetic": "/læst/",
        "emoji": "🧭",
        "syllables": [
          "la",
          "st"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s2-u6-pancake",
        "unitId": "ji-g5s2-u6",
        "en": "pancake",
        "zh": "薄烤饼；粉饼",
        "phonetic": "/ˈpænkeɪk/",
        "emoji": "🧭",
        "syllables": [
          "panc",
          "a",
          "ke"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g5s2-u6-proud",
        "unitId": "ji-g5s2-u6",
        "en": "proud",
        "zh": "自豪的；得意的",
        "phonetic": "/praʊd/",
        "emoji": "🧭",
        "syllables": [
          "pro",
          "ud"
        ],
        "tricky": "ou"
      },
      {
        "id": "ji-g5s2-u6-ride",
        "unitId": "ji-g5s2-u6",
        "en": "ride",
        "zh": "骑；乘坐",
        "phonetic": "/raɪd/",
        "emoji": "🧭",
        "syllables": [
          "ri",
          "de"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g5s2-u6-robber",
        "unitId": "ji-g5s2-u6",
        "en": "robber",
        "zh": "强盗；盗贼",
        "phonetic": "/ˈrɑːbər/",
        "emoji": "🧭",
        "syllables": [
          "robb",
          "er"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s2-u6-sheriff",
        "unitId": "ji-g5s2-u6",
        "en": "sheriff",
        "zh": "州长；郡治安官",
        "phonetic": "/ˈʃerɪf/",
        "emoji": "🧭",
        "syllables": [
          "sh",
          "er",
          "iff"
        ],
        "tricky": "sh"
      },
      {
        "id": "ji-g5s2-u6-short",
        "unitId": "ji-g5s2-u6",
        "en": "short",
        "zh": "短；缺乏",
        "phonetic": "/ʃɔːrt/",
        "emoji": "🧭",
        "syllables": [
          "sho",
          "rt"
        ],
        "tricky": "sh"
      },
      {
        "id": "ji-g5s2-u6-soup",
        "unitId": "ji-g5s2-u6",
        "en": "soup",
        "zh": "汤；羹",
        "phonetic": "/suːp/",
        "emoji": "🧭",
        "syllables": [
          "so",
          "up"
        ],
        "tricky": "ou"
      },
      {
        "id": "ji-g5s2-u6-strong",
        "unitId": "ji-g5s2-u6",
        "en": "strong",
        "zh": "坚强的；强壮的",
        "phonetic": "/strɔːŋ/",
        "emoji": "🧭",
        "syllables": [
          "str",
          "ong"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g5s2-u6-swimmer",
        "unitId": "ji-g5s2-u6",
        "en": "swimmer",
        "zh": "游泳者",
        "phonetic": "/ˈswɪmər/",
        "emoji": "🧭",
        "syllables": [
          "sw",
          "im",
          "mer"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g5s2-u6-thin",
        "unitId": "ji-g5s2-u6",
        "en": "thin",
        "zh": "细小部分；薄的",
        "phonetic": "/θɪn/",
        "emoji": "🧭",
        "syllables": [
          "th",
          "in"
        ],
        "tricky": "th"
      },
      {
        "id": "ji-g5s2-u6-worry",
        "unitId": "ji-g5s2-u6",
        "en": "worry",
        "zh": "担心；烦恼",
        "phonetic": "/ˈwɜːri/",
        "emoji": "🧭",
        "syllables": [
          "wor",
          "ry"
        ],
        "tricky": "o"
      }
    ]
  },
  {
    "id": "ji-g5s2-u7",
    "edition": "joinin",
    "grade": "g5s2",
    "gradeLabel": "五年级下册",
    "unitLabel": "拓展篇",
    "title": "沙滩城堡秀",
    "icon": "🏖️",
    "themeColor": "#FF9FF3",
    "bossSkin": "boss_octo",
    "bossName": "深海章鱼机甲王",
    "sticker": {
      "id": "st-ji-g5s2-u7",
      "name": "城堡建筑师",
      "icon": "🏖️",
      "desc": "攻克 Join In 五年级下册 拓展篇《沙滩城堡秀》解锁"
    },
    "words": [
      {
        "id": "ji-g5s2-u7-build",
        "unitId": "ji-g5s2-u7",
        "en": "build",
        "zh": "构造；体形",
        "phonetic": "/bɪld/",
        "emoji": "🏖️",
        "syllables": [
          "bui",
          "ld"
        ],
        "tricky": "ui"
      },
      {
        "id": "ji-g5s2-u7-butter",
        "unitId": "ji-g5s2-u7",
        "en": "butter",
        "zh": "黄油；奶油",
        "phonetic": "/ˈbʌtər/",
        "emoji": "🏖️",
        "syllables": [
          "butt",
          "er"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g5s2-u7-childish",
        "unitId": "ji-g5s2-u7",
        "en": "childish",
        "zh": "幼稚的；孩子气的",
        "phonetic": "/ˈtʃaɪldɪʃ/",
        "emoji": "🏖️",
        "syllables": [
          "ch",
          "ild",
          "ish"
        ],
        "tricky": "ch"
      },
      {
        "id": "ji-g5s2-u7-daughter",
        "unitId": "ji-g5s2-u7",
        "en": "daughter",
        "zh": "女儿",
        "phonetic": "/ˈdɔːtər/",
        "emoji": "🏖️",
        "syllables": [
          "da",
          "ugh",
          "ter"
        ],
        "tricky": "au"
      },
      {
        "id": "ji-g5s2-u7-drink",
        "unitId": "ji-g5s2-u7",
        "en": "drink",
        "zh": "酒；饮料",
        "phonetic": "/drɪŋk/",
        "emoji": "🧃",
        "syllables": [
          "dri",
          "nk"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g5s2-u7-quite-a-lot",
        "unitId": "ji-g5s2-u7",
        "en": "quite a lot",
        "zh": "相当多；好些",
        "phonetic": "",
        "emoji": "🏖️",
        "syllables": [
          "qui",
          "te",
          "a",
          "lot"
        ],
        "tricky": "qu"
      },
      {
        "id": "ji-g5s2-u7-really",
        "unitId": "ji-g5s2-u7",
        "en": "Really?",
        "zh": "真的吗？",
        "phonetic": "/ˈriːəli/",
        "emoji": "🏖️",
        "syllables": [
          "Really?"
        ],
        "tricky": "ea"
      },
      {
        "id": "ji-g5s2-u7-sand-castle",
        "unitId": "ji-g5s2-u7",
        "en": "sand castle",
        "zh": "沙堡",
        "phonetic": "/sænd ˈkæsl/",
        "emoji": "🏝️",
        "syllables": [
          "sa",
          "nd",
          "cast",
          "le"
        ],
        "tricky": "a"
      }
    ]
  },
  {
    "id": "ji-g6s1-u0",
    "edition": "joinin",
    "grade": "g6s1",
    "gradeLabel": "六年级上册",
    "unitLabel": "Starter",
    "title": "开学新计划",
    "icon": "🎬",
    "themeColor": "#F368E0",
    "bossSkin": "boss_dino",
    "bossName": "积木暴龙霸王",
    "sticker": {
      "id": "st-ji-g6s1-u0",
      "name": "计划小管家",
      "icon": "🎬",
      "desc": "攻克 Join In 六年级上册 Starter《开学新计划》解锁"
    },
    "words": [
      {
        "id": "ji-g6s1-u0-cinema",
        "unitId": "ji-g6s1-u0",
        "en": "cinema",
        "zh": "电影；电影院",
        "phonetic": "/ˈsɪnəmə/",
        "emoji": "🎬",
        "syllables": [
          "ci",
          "ne",
          "ma"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g6s1-u0-cry-out",
        "unitId": "ji-g6s1-u0",
        "en": "cry out",
        "zh": "大喊",
        "phonetic": "",
        "emoji": "😯",
        "syllables": [
          "cry",
          "out"
        ],
        "tricky": "ou"
      },
      {
        "id": "ji-g6s1-u0-exercise",
        "unitId": "ji-g6s1-u0",
        "en": "exercise",
        "zh": "锻炼；练习",
        "phonetic": "/ˈeksərsaɪz/",
        "emoji": "🎬",
        "syllables": [
          "exerc",
          "i",
          "se"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g6s1-u0-few",
        "unitId": "ji-g6s1-u0",
        "en": "few",
        "zh": "很少；几个",
        "phonetic": "/fjuː/",
        "emoji": "🎬",
        "syllables": [
          "f",
          "ew"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g6s1-u0-get-along",
        "unitId": "ji-g6s1-u0",
        "en": "get along",
        "zh": "相处；进展",
        "phonetic": "",
        "emoji": "🎬",
        "syllables": [
          "get",
          "alo",
          "ng"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g6s1-u0-grade",
        "unitId": "ji-g6s1-u0",
        "en": "grade",
        "zh": "年级；成绩",
        "phonetic": "/ɡreɪd/",
        "emoji": "🎬",
        "syllables": [
          "gra",
          "de"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s1-u0-left",
        "unitId": "ji-g6s1-u0",
        "en": "left",
        "zh": "左；离开(过去式)",
        "phonetic": "/left/",
        "emoji": "🎬",
        "syllables": [
          "le",
          "ft"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g6s1-u0-plan",
        "unitId": "ji-g6s1-u0",
        "en": "plan",
        "zh": "计划",
        "phonetic": "/plæn/",
        "emoji": "🎬",
        "syllables": [
          "pl",
          "an"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s1-u0-spend",
        "unitId": "ji-g6s1-u0",
        "en": "spend",
        "zh": "预算；度过",
        "phonetic": "/spend/",
        "emoji": "🎬",
        "syllables": [
          "spe",
          "nd"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g6s1-u0-supermarket",
        "unitId": "ji-g6s1-u0",
        "en": "supermarket",
        "zh": "超市",
        "phonetic": "/ˈsuːpərmɑːrkɪt/",
        "emoji": "🏰",
        "syllables": [
          "su",
          "perm",
          "arket"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g6s1-u0-that-s-all-right",
        "unitId": "ji-g6s1-u0",
        "en": "That's all right.",
        "zh": "不要紧；没关系",
        "phonetic": "",
        "emoji": "🎬",
        "syllables": [
          "That's",
          "all",
          "right."
        ],
        "tricky": "Th"
      },
      {
        "id": "ji-g6s1-u0-that-s-ok",
        "unitId": "ji-g6s1-u0",
        "en": "That's OK.",
        "zh": "不用了；可以",
        "phonetic": "",
        "emoji": "🎬",
        "syllables": [
          "That's",
          "OK."
        ],
        "tricky": "Th"
      },
      {
        "id": "ji-g6s1-u0-trip",
        "unitId": "ji-g6s1-u0",
        "en": "trip",
        "zh": "旅行",
        "phonetic": "/trɪp/",
        "emoji": "🎬",
        "syllables": [
          "tr",
          "ip"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g6s1-u0-turn-on",
        "unitId": "ji-g6s1-u0",
        "en": "turn on",
        "zh": "转向；对…进行突击",
        "phonetic": "/tɜːrn ɑːn/",
        "emoji": "🎬",
        "syllables": [
          "tu",
          "rn",
          "on"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g6s1-u0-will",
        "unitId": "ji-g6s1-u0",
        "en": "will",
        "zh": "意志；决心",
        "phonetic": "/wɪl/",
        "emoji": "🎬",
        "syllables": [
          "wi",
          "ll"
        ],
        "tricky": "i"
      }
    ]
  },
  {
    "id": "ji-g6s1-u1",
    "edition": "joinin",
    "grade": "g6s1",
    "gradeLabel": "六年级上册",
    "unitLabel": "Unit 1",
    "title": "多彩学科课",
    "icon": "🌍",
    "themeColor": "#FF9F43",
    "bossSkin": "boss_dj",
    "bossName": "DJ 墨水大魔王",
    "sticker": {
      "id": "st-ji-g6s1-u1",
      "name": "全科小学霸",
      "icon": "🌍",
      "desc": "攻克 Join In 六年级上册 Unit 1《多彩学科课》解锁"
    },
    "words": [
      {
        "id": "ji-g6s1-u1-act",
        "unitId": "ji-g6s1-u1",
        "en": "act",
        "zh": "行为；行动",
        "phonetic": "/ækt/",
        "emoji": "🌍",
        "syllables": [
          "a",
          "ct"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s1-u1-by",
        "unitId": "ji-g6s1-u1",
        "en": "by",
        "zh": "乘；在……旁",
        "phonetic": "/baɪ/",
        "emoji": "🌍",
        "syllables": [
          "by"
        ],
        "tricky": "b"
      },
      {
        "id": "ji-g6s1-u1-dialogue",
        "unitId": "ji-g6s1-u1",
        "en": "dialogue",
        "zh": "对话",
        "phonetic": "/ˈdaɪəlɔːɡ/",
        "emoji": "🌍",
        "syllables": [
          "dia",
          "lo",
          "gue"
        ],
        "tricky": "ia"
      },
      {
        "id": "ji-g6s1-u1-drama",
        "unitId": "ji-g6s1-u1",
        "en": "drama",
        "zh": "戏剧",
        "phonetic": "/ˈdrɑːmə/",
        "emoji": "🌍",
        "syllables": [
          "dra",
          "ma"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s1-u1-fan",
        "unitId": "ji-g6s1-u1",
        "en": "fan",
        "zh": "风扇；迷",
        "phonetic": "/fæn/",
        "emoji": "🌍",
        "syllables": [
          "f",
          "an"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s1-u1-french",
        "unitId": "ji-g6s1-u1",
        "en": "French",
        "zh": "法语；法国的",
        "phonetic": "/frentʃ/",
        "emoji": "🌍",
        "syllables": [
          "Fre",
          "nch"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g6s1-u1-geography",
        "unitId": "ji-g6s1-u1",
        "en": "geography",
        "zh": "地理；地形",
        "phonetic": "/dʒiˈɑːɡrəfi/",
        "emoji": "🌍",
        "syllables": [
          "geo",
          "gra",
          "phy"
        ],
        "tricky": "eo"
      },
      {
        "id": "ji-g6s1-u1-history",
        "unitId": "ji-g6s1-u1",
        "en": "history",
        "zh": "历史",
        "phonetic": "/ˈhɪstri/",
        "emoji": "🌍",
        "syllables": [
          "hist",
          "o",
          "ry"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g6s1-u1-ict",
        "unitId": "ji-g6s1-u1",
        "en": "ICT",
        "zh": "结缔组织炎症；粘土工艺学会",
        "phonetic": "/ˌaɪ siː ˈtiː/",
        "emoji": "🌍",
        "syllables": [
          "I",
          "CT"
        ],
        "tricky": "I"
      },
      {
        "id": "ji-g6s1-u1-language",
        "unitId": "ji-g6s1-u1",
        "en": "language",
        "zh": "语言；语言文字",
        "phonetic": "/ˈlæŋɡwɪdʒ/",
        "emoji": "🌍",
        "syllables": [
          "lang",
          "ua",
          "ge"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s1-u1-nice",
        "unitId": "ji-g6s1-u1",
        "en": "nice",
        "zh": "精密的；美好的",
        "phonetic": "/naɪs/",
        "emoji": "🌍",
        "syllables": [
          "ni",
          "ce"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g6s1-u1-play",
        "unitId": "ji-g6s1-u1",
        "en": "play",
        "zh": "玩耍；戏剧",
        "phonetic": "/pleɪ/",
        "emoji": "🌍",
        "syllables": [
          "pl",
          "ay"
        ],
        "tricky": "ay"
      },
      {
        "id": "ji-g6s1-u1-pop",
        "unitId": "ji-g6s1-u1",
        "en": "pop",
        "zh": "卖点广告",
        "phonetic": "/pɑːp/",
        "emoji": "🌍",
        "syllables": [
          "p",
          "op"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g6s1-u1-south",
        "unitId": "ji-g6s1-u1",
        "en": "south",
        "zh": "南方；南边",
        "phonetic": "/saʊθ/",
        "emoji": "🌍",
        "syllables": [
          "sou",
          "th"
        ],
        "tricky": "ou"
      }
    ]
  },
  {
    "id": "ji-g6s1-u2",
    "edition": "joinin",
    "grade": "g6s1",
    "gradeLabel": "六年级上册",
    "unitLabel": "Unit 2",
    "title": "首都文化游",
    "icon": "🏛️",
    "themeColor": "#54A0FF",
    "bossSkin": "boss_octo",
    "bossName": "深海章鱼机甲王",
    "sticker": {
      "id": "st-ji-g6s1-u2",
      "name": "文化小使者",
      "icon": "🏛️",
      "desc": "攻克 Join In 六年级上册 Unit 2《首都文化游》解锁"
    },
    "words": [
      {
        "id": "ji-g6s1-u2-around",
        "unitId": "ji-g6s1-u2",
        "en": "around",
        "zh": "四处；在…周围",
        "phonetic": "/əˈraʊnd/",
        "emoji": "🏛️",
        "syllables": [
          "aro",
          "und"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s1-u2-at-the-moment",
        "unitId": "ji-g6s1-u2",
        "en": "at the moment",
        "zh": "此刻；现在",
        "phonetic": "",
        "emoji": "🏛️",
        "syllables": [
          "at",
          "the",
          "mo",
          "ment"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s1-u2-building",
        "unitId": "ji-g6s1-u2",
        "en": "building",
        "zh": "建筑；建筑物",
        "phonetic": "/ˈbɪldɪŋ/",
        "emoji": "🏰",
        "syllables": [
          "bu",
          "ild",
          "ing"
        ],
        "tricky": "ui"
      },
      {
        "id": "ji-g6s1-u2-busy",
        "unitId": "ji-g6s1-u2",
        "en": "busy",
        "zh": "忙碌的；热闹的",
        "phonetic": "/ˈbɪzi/",
        "emoji": "🏛️",
        "syllables": [
          "bu",
          "sy"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g6s1-u2-by",
        "unitId": "ji-g6s1-u2",
        "en": "by",
        "zh": "乘；在……旁",
        "phonetic": "/baɪ/",
        "emoji": "🏛️",
        "syllables": [
          "by"
        ],
        "tricky": "b"
      },
      {
        "id": "ji-g6s1-u2-capital",
        "unitId": "ji-g6s1-u2",
        "en": "capital",
        "zh": "首都；省会",
        "phonetic": "/ˈkæpɪt(ə)l/",
        "emoji": "🌍",
        "syllables": [
          "ca",
          "pi",
          "tal"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s1-u2-culture",
        "unitId": "ji-g6s1-u2",
        "en": "culture",
        "zh": "文化",
        "phonetic": "/ˈkʌltʃər/",
        "emoji": "🏛️",
        "syllables": [
          "cult",
          "u",
          "re"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g6s1-u2-direction",
        "unitId": "ji-g6s1-u2",
        "en": "direction",
        "zh": "方向",
        "phonetic": "/dəˈrekʃn/",
        "emoji": "🏛️",
        "syllables": [
          "di",
          "rect",
          "ion"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g6s1-u2-east",
        "unitId": "ji-g6s1-u2",
        "en": "east",
        "zh": "东方；东风",
        "phonetic": "/iːst/",
        "emoji": "🏛️",
        "syllables": [
          "ea",
          "st"
        ],
        "tricky": "ea"
      },
      {
        "id": "ji-g6s1-u2-famous",
        "unitId": "ji-g6s1-u2",
        "en": "famous",
        "zh": "著名的；极好的",
        "phonetic": "/ˈfeɪməs/",
        "emoji": "🏛️",
        "syllables": [
          "fa",
          "mous"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s1-u2-first",
        "unitId": "ji-g6s1-u2",
        "en": "first",
        "zh": "第一",
        "phonetic": "/fɜːrst/",
        "emoji": "🏅",
        "syllables": [
          "fir",
          "st"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g6s1-u2-map",
        "unitId": "ji-g6s1-u2",
        "en": "map",
        "zh": "映射；计划",
        "phonetic": "/mæp/",
        "emoji": "🌍",
        "syllables": [
          "m",
          "ap"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s1-u2-middle",
        "unitId": "ji-g6s1-u2",
        "en": "middle",
        "zh": "中间的；中部的",
        "phonetic": "/ˈmɪd(ə)l/",
        "emoji": "🏛️",
        "syllables": [
          "midd",
          "le"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g6s1-u2-most",
        "unitId": "ji-g6s1-u2",
        "en": "most",
        "zh": "最多的",
        "phonetic": "/moʊst/",
        "emoji": "🏛️",
        "syllables": [
          "mo",
          "st"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g6s1-u2-north",
        "unitId": "ji-g6s1-u2",
        "en": "north",
        "zh": "北；北方",
        "phonetic": "/nɔːrθ/",
        "emoji": "🏛️",
        "syllables": [
          "nor",
          "th"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g6s1-u2-palace",
        "unitId": "ji-g6s1-u2",
        "en": "palace",
        "zh": "宫殿；宅邸",
        "phonetic": "/ˈpæləs/",
        "emoji": "🏛️",
        "syllables": [
          "pa",
          "la",
          "ce"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s1-u2-queen",
        "unitId": "ji-g6s1-u2",
        "en": "Queen",
        "zh": "女王；王后",
        "phonetic": "",
        "emoji": "🏛️",
        "syllables": [
          "Que",
          "en"
        ],
        "tricky": "Qu"
      },
      {
        "id": "ji-g6s1-u2-right",
        "unitId": "ji-g6s1-u2",
        "en": "right",
        "zh": "右；正确的",
        "phonetic": "/raɪt/",
        "emoji": "🏛️",
        "syllables": [
          "rig",
          "ht"
        ],
        "tricky": "igh"
      },
      {
        "id": "ji-g6s1-u2-river",
        "unitId": "ji-g6s1-u2",
        "en": "river",
        "zh": "河流",
        "phonetic": "/ˈrɪvər/",
        "emoji": "🏝️",
        "syllables": [
          "ri",
          "ver"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g6s1-u2-second",
        "unitId": "ji-g6s1-u2",
        "en": "second",
        "zh": "第二；秒",
        "phonetic": "/ˈsekənd/",
        "emoji": "🏅",
        "syllables": [
          "se",
          "cond"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g6s1-u2-third",
        "unitId": "ji-g6s1-u2",
        "en": "third",
        "zh": "第三",
        "phonetic": "/θɜːrd/",
        "emoji": "🏅",
        "syllables": [
          "thi",
          "rd"
        ],
        "tricky": "th"
      },
      {
        "id": "ji-g6s1-u2-twin-towers",
        "unitId": "ji-g6s1-u2",
        "en": "twin towers",
        "zh": "双子塔；双塔",
        "phonetic": "",
        "emoji": "🏛️",
        "syllables": [
          "tw",
          "in",
          "to",
          "wers"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g6s1-u2-west",
        "unitId": "ji-g6s1-u2",
        "en": "west",
        "zh": "西；西方",
        "phonetic": "/west/",
        "emoji": "🏛️",
        "syllables": [
          "we",
          "st"
        ],
        "tricky": "e"
      }
    ]
  },
  {
    "id": "ji-g6s1-u3",
    "edition": "joinin",
    "grade": "g6s1",
    "gradeLabel": "六年级上册",
    "unitLabel": "Unit 3",
    "title": "节日大聚会",
    "icon": "🌽",
    "themeColor": "#10AC84",
    "bossSkin": "boss_dino",
    "bossName": "积木暴龙霸王",
    "sticker": {
      "id": "st-ji-g6s1-u3",
      "name": "聚会组织者",
      "icon": "🌽",
      "desc": "攻克 Join In 六年级上册 Unit 3《节日大聚会》解锁"
    },
    "words": [
      {
        "id": "ji-g6s1-u3-anything",
        "unitId": "ji-g6s1-u3",
        "en": "anything",
        "zh": "任何事",
        "phonetic": "/ˈeniθɪŋ/",
        "emoji": "🌽",
        "syllables": [
          "an",
          "yth",
          "ing"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s1-u3-back",
        "unitId": "ji-g6s1-u3",
        "en": "back",
        "zh": "后面；背部",
        "phonetic": "/bæk/",
        "emoji": "🌽",
        "syllables": [
          "ba",
          "ck"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s1-u3-call-out",
        "unitId": "ji-g6s1-u3",
        "en": "call out",
        "zh": "大声叫出",
        "phonetic": "/ˈkɔːl aʊt/",
        "emoji": "🌽",
        "syllables": [
          "ca",
          "ll",
          "out"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s1-u3-check",
        "unitId": "ji-g6s1-u3",
        "en": "check",
        "zh": "支票；制止",
        "phonetic": "/tʃek/",
        "emoji": "🌽",
        "syllables": [
          "che",
          "ck"
        ],
        "tricky": "ch"
      },
      {
        "id": "ji-g6s1-u3-check-out",
        "unitId": "ji-g6s1-u3",
        "en": "check out",
        "zh": "查看；核对",
        "phonetic": "/tʃek aʊt/",
        "emoji": "🌽",
        "syllables": [
          "che",
          "ck",
          "out"
        ],
        "tricky": "ch"
      },
      {
        "id": "ji-g6s1-u3-corn",
        "unitId": "ji-g6s1-u3",
        "en": "corn",
        "zh": "玉米",
        "phonetic": "/kɔːrn/",
        "emoji": "🥗",
        "syllables": [
          "co",
          "rn"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g6s1-u3-dark",
        "unitId": "ji-g6s1-u3",
        "en": "dark",
        "zh": "黑暗的；深色的",
        "phonetic": "/dɑːrk/",
        "emoji": "🌽",
        "syllables": [
          "da",
          "rk"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s1-u3-doorbell",
        "unitId": "ji-g6s1-u3",
        "en": "doorbell",
        "zh": "门铃",
        "phonetic": "/ˈdɔːrbel/",
        "emoji": "🌽",
        "syllables": [
          "do",
          "orb",
          "ell"
        ],
        "tricky": "oor"
      },
      {
        "id": "ji-g6s1-u3-down",
        "unitId": "ji-g6s1-u3",
        "en": "down",
        "zh": "沿着；往下",
        "phonetic": "/daʊn/",
        "emoji": "🌽",
        "syllables": [
          "do",
          "wn"
        ],
        "tricky": "ow"
      },
      {
        "id": "ji-g6s1-u3-dress-up",
        "unitId": "ji-g6s1-u3",
        "en": "dress up",
        "zh": "乔装；装扮",
        "phonetic": "/dres ʌp/",
        "emoji": "👗",
        "syllables": [
          "dre",
          "ss",
          "up"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g6s1-u3-far",
        "unitId": "ji-g6s1-u3",
        "en": "far",
        "zh": "远的",
        "phonetic": "/fɑːr/",
        "emoji": "🌽",
        "syllables": [
          "f",
          "ar"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s1-u3-festival",
        "unitId": "ji-g6s1-u3",
        "en": "festival",
        "zh": "节日；庆祝",
        "phonetic": "/ˈfestɪvl/",
        "emoji": "🎉",
        "syllables": [
          "fest",
          "i",
          "val"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g6s1-u3-fourth",
        "unitId": "ji-g6s1-u3",
        "en": "fourth",
        "zh": "第四",
        "phonetic": "/fɔːrθ/",
        "emoji": "🏅",
        "syllables": [
          "fou",
          "rth"
        ],
        "tricky": "our"
      },
      {
        "id": "ji-g6s1-u3-full",
        "unitId": "ji-g6s1-u3",
        "en": "full",
        "zh": "全部；完整",
        "phonetic": "/fʊl/",
        "emoji": "🌽",
        "syllables": [
          "fu",
          "ll"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g6s1-u3-get",
        "unitId": "ji-g6s1-u3",
        "en": "get",
        "zh": "生殖；幼兽",
        "phonetic": "/ɡet/",
        "emoji": "🌽",
        "syllables": [
          "g",
          "et"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g6s1-u3-halloween",
        "unitId": "ji-g6s1-u3",
        "en": "Halloween",
        "zh": "万圣节前夕",
        "phonetic": "/ˌhæloʊˈiːn/",
        "emoji": "🌽",
        "syllables": [
          "Hall",
          "o",
          "ween"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s1-u3-hunt",
        "unitId": "ji-g6s1-u3",
        "en": "hunt",
        "zh": "狩猎；搜寻",
        "phonetic": "/hʌnt/",
        "emoji": "🌽",
        "syllables": [
          "hu",
          "nt"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g6s1-u3-important",
        "unitId": "ji-g6s1-u3",
        "en": "important",
        "zh": "重要的；重大的",
        "phonetic": "/ɪmˈpɔːrtnt/",
        "emoji": "🌽",
        "syllables": [
          "imp",
          "ort",
          "ant"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g6s1-u3-invite",
        "unitId": "ji-g6s1-u3",
        "en": "invite",
        "zh": "邀请；招待",
        "phonetic": "/ɪnˈvaɪt/",
        "emoji": "🌽",
        "syllables": [
          "inv",
          "i",
          "te"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g6s1-u3-land",
        "unitId": "ji-g6s1-u3",
        "en": "land",
        "zh": "国土；陆地",
        "phonetic": "/lænd/",
        "emoji": "🌽",
        "syllables": [
          "la",
          "nd"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s1-u3-lock-out",
        "unitId": "ji-g6s1-u3",
        "en": "lock out",
        "zh": "锁定；停工",
        "phonetic": "/'lɔkaut/",
        "emoji": "🌽",
        "syllables": [
          "lo",
          "ck",
          "out"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g6s1-u3-lunar",
        "unitId": "ji-g6s1-u3",
        "en": "lunar",
        "zh": "月亮的；月球的",
        "phonetic": "/ˈluːnər/",
        "emoji": "🌽",
        "syllables": [
          "lu",
          "nar"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g6s1-u3-mid-autumn-festival",
        "unitId": "ji-g6s1-u3",
        "en": "Mid-Autumn Festival",
        "zh": "中秋节",
        "phonetic": "",
        "emoji": "🍁",
        "syllables": [
          "Mid-Autumn",
          "Fest",
          "i",
          "val"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g6s1-u3-moon-cake",
        "unitId": "ji-g6s1-u3",
        "en": "moon cake",
        "zh": "【食】月饼",
        "phonetic": "",
        "emoji": "🍔",
        "syllables": [
          "mo",
          "on",
          "ca",
          "ke"
        ],
        "tricky": "oo"
      },
      {
        "id": "ji-g6s1-u3-myself",
        "unitId": "ji-g6s1-u3",
        "en": "myself",
        "zh": "我自己；我亲自",
        "phonetic": "/maɪˈself/",
        "emoji": "🌽",
        "syllables": [
          "my",
          "self"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g6s1-u3-native-american",
        "unitId": "ji-g6s1-u3",
        "en": "Native American",
        "zh": "土著美国人",
        "phonetic": "",
        "emoji": "🌽",
        "syllables": [
          "Na",
          "ti",
          "ve",
          "Ame",
          "ri",
          "can"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s1-u3-nobody",
        "unitId": "ji-g6s1-u3",
        "en": "nobody",
        "zh": "无人；没有人",
        "phonetic": "/ˈnoʊbədi/",
        "emoji": "🌽",
        "syllables": [
          "no",
          "bo",
          "dy"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g6s1-u3-officer",
        "unitId": "ji-g6s1-u3",
        "en": "officer",
        "zh": "军官；警官",
        "phonetic": "/ˈɑːfɪsər/",
        "emoji": "👮",
        "syllables": [
          "off",
          "i",
          "cer"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g6s1-u3-peanut",
        "unitId": "ji-g6s1-u3",
        "en": "peanut",
        "zh": "花生",
        "phonetic": "/ˈpiːnʌt/",
        "emoji": "🌽",
        "syllables": [
          "pea",
          "nut"
        ],
        "tricky": "ea"
      },
      {
        "id": "ji-g6s1-u3-plant",
        "unitId": "ji-g6s1-u3",
        "en": "plant",
        "zh": "植物；种植",
        "phonetic": "/plænt/",
        "emoji": "🌸",
        "syllables": [
          "pla",
          "nt"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s1-u3-ring",
        "unitId": "ji-g6s1-u3",
        "en": "ring",
        "zh": "戒指；铃声",
        "phonetic": "/rɪŋ/",
        "emoji": "🌽",
        "syllables": [
          "ri",
          "ng"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g6s1-u3-strange",
        "unitId": "ji-g6s1-u3",
        "en": "strange",
        "zh": "奇怪的；陌生的",
        "phonetic": "/streɪndʒ/",
        "emoji": "🌽",
        "syllables": [
          "st",
          "ra",
          "nge"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s1-u3-surprise",
        "unitId": "ji-g6s1-u3",
        "en": "surprise",
        "zh": "惊奇；诧异",
        "phonetic": "/sərˈpraɪz/",
        "emoji": "🌽",
        "syllables": [
          "surp",
          "ri",
          "se"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g6s1-u3-sweet-potato",
        "unitId": "ji-g6s1-u3",
        "en": "sweet potato",
        "zh": "【植】甘薯",
        "phonetic": "",
        "emoji": "🥔",
        "syllables": [
          "swe",
          "et",
          "po",
          "ta",
          "to"
        ],
        "tricky": "ee"
      },
      {
        "id": "ji-g6s1-u3-thanksgiving",
        "unitId": "ji-g6s1-u3",
        "en": "Thanksgiving",
        "zh": "感恩节",
        "phonetic": "",
        "emoji": "🌽",
        "syllables": [
          "Thank",
          "sgi",
          "ving"
        ],
        "tricky": "Th"
      },
      {
        "id": "ji-g6s1-u3-the-mayflower",
        "unitId": "ji-g6s1-u3",
        "en": "the Mayflower",
        "zh": "五月花号；五月花号船",
        "phonetic": "",
        "emoji": "🌽",
        "syllables": [
          "the",
          "Mayfl",
          "o",
          "wer"
        ],
        "tricky": "th"
      },
      {
        "id": "ji-g6s1-u3-treat",
        "unitId": "ji-g6s1-u3",
        "en": "treat",
        "zh": "请客；款待",
        "phonetic": "/triːt/",
        "emoji": "🌽",
        "syllables": [
          "tre",
          "at"
        ],
        "tricky": "ea"
      },
      {
        "id": "ji-g6s1-u3-trick",
        "unitId": "ji-g6s1-u3",
        "en": "trick",
        "zh": "诡计；恶作剧",
        "phonetic": "/trɪk/",
        "emoji": "🌽",
        "syllables": [
          "tri",
          "ck"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g6s1-u3-trick-or-treat",
        "unitId": "ji-g6s1-u3",
        "en": "trick or treat",
        "zh": "不给糖就捣蛋",
        "phonetic": "",
        "emoji": "🌽",
        "syllables": [
          "tri",
          "ck",
          "or",
          "tre",
          "at"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g6s1-u3-turkey",
        "unitId": "ji-g6s1-u3",
        "en": "turkey",
        "zh": "土耳其",
        "phonetic": "/ˈtɜːrki/",
        "emoji": "🌽",
        "syllables": [
          "turk",
          "ey"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g6s1-u3-upstairs",
        "unitId": "ji-g6s1-u3",
        "en": "upstairs",
        "zh": "楼上；楼上的",
        "phonetic": "/ˌʌpˈsterz/",
        "emoji": "🌽",
        "syllables": [
          "up",
          "sta",
          "irs"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g6s1-u3-wild",
        "unitId": "ji-g6s1-u3",
        "en": "wild",
        "zh": "荒野；野生的",
        "phonetic": "/waɪld/",
        "emoji": "🌽",
        "syllables": [
          "wi",
          "ld"
        ],
        "tricky": "i"
      }
    ]
  },
  {
    "id": "ji-g6s1-u4",
    "edition": "joinin",
    "grade": "g6s1",
    "gradeLabel": "六年级上册",
    "unitLabel": "Unit 4",
    "title": "急救安全营",
    "icon": "🩹",
    "themeColor": "#FF6B6B",
    "bossSkin": "boss_dj",
    "bossName": "DJ 墨水大魔王",
    "sticker": {
      "id": "st-ji-g6s1-u4",
      "name": "安全小卫士",
      "icon": "🩹",
      "desc": "攻克 Join In 六年级上册 Unit 4《急救安全营》解锁"
    },
    "words": [
      {
        "id": "ji-g6s1-u4-accident",
        "unitId": "ji-g6s1-u4",
        "en": "accident",
        "zh": "事故；意外",
        "phonetic": "/ˈæksɪdənt/",
        "emoji": "🩹",
        "syllables": [
          "acc",
          "i",
          "dent"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s1-u4-bandage",
        "unitId": "ji-g6s1-u4",
        "en": "bandage",
        "zh": "绷带；用绷带包扎",
        "phonetic": "/ˈbændɪdʒ/",
        "emoji": "🩺",
        "syllables": [
          "band",
          "a",
          "ge"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s1-u4-belt",
        "unitId": "ji-g6s1-u4",
        "en": "belt",
        "zh": "腰带",
        "phonetic": "/belt/",
        "emoji": "🧣",
        "syllables": [
          "be",
          "lt"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g6s1-u4-bottle",
        "unitId": "ji-g6s1-u4",
        "en": "bottle",
        "zh": "瓶子；一瓶的容量",
        "phonetic": "/ˈbɑːtl/",
        "emoji": "🩹",
        "syllables": [
          "bott",
          "le"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g6s1-u4-campsite",
        "unitId": "ji-g6s1-u4",
        "en": "campsite",
        "zh": "营地",
        "phonetic": "/ˈkæmpsaɪt/",
        "emoji": "🩹",
        "syllables": [
          "camp",
          "si",
          "te"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s1-u4-cut",
        "unitId": "ji-g6s1-u4",
        "en": "cut",
        "zh": "伤口；切口",
        "phonetic": "/kʌt/",
        "emoji": "🩹",
        "syllables": [
          "c",
          "ut"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g6s1-u4-deep",
        "unitId": "ji-g6s1-u4",
        "en": "deep",
        "zh": "深的",
        "phonetic": "/diːp/",
        "emoji": "🩹",
        "syllables": [
          "de",
          "ep"
        ],
        "tricky": "ee"
      },
      {
        "id": "ji-g6s1-u4-finally",
        "unitId": "ji-g6s1-u4",
        "en": "finally",
        "zh": "最后；终于",
        "phonetic": "/ˈfaɪnəli/",
        "emoji": "🩹",
        "syllables": [
          "fi",
          "na",
          "lly"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g6s1-u4-helmet",
        "unitId": "ji-g6s1-u4",
        "en": "helmet",
        "zh": "钢盔；头盔",
        "phonetic": "/ˈhelmɪt/",
        "emoji": "🧢",
        "syllables": [
          "helm",
          "et"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g6s1-u4-keep",
        "unitId": "ji-g6s1-u4",
        "en": "keep",
        "zh": "保持；经营",
        "phonetic": "/kiːp/",
        "emoji": "🩹",
        "syllables": [
          "ke",
          "ep"
        ],
        "tricky": "ee"
      },
      {
        "id": "ji-g6s1-u4-keep-to",
        "unitId": "ji-g6s1-u4",
        "en": "keep to",
        "zh": "坚持；固守",
        "phonetic": "",
        "emoji": "🩹",
        "syllables": [
          "ke",
          "ep",
          "to"
        ],
        "tricky": "ee"
      },
      {
        "id": "ji-g6s1-u4-kind",
        "unitId": "ji-g6s1-u4",
        "en": "kind",
        "zh": "和蔼的；种类",
        "phonetic": "/kaɪnd/",
        "emoji": "🩹",
        "syllables": [
          "ki",
          "nd"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g6s1-u4-matter",
        "unitId": "ji-g6s1-u4",
        "en": "matter",
        "zh": "物质；事件",
        "phonetic": "/ˈmætər/",
        "emoji": "🩹",
        "syllables": [
          "matt",
          "er"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s1-u4-pad",
        "unitId": "ji-g6s1-u4",
        "en": "pad",
        "zh": "衬垫；护具",
        "phonetic": "/pæd/",
        "emoji": "🩹",
        "syllables": [
          "p",
          "ad"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s1-u4-put-away",
        "unitId": "ji-g6s1-u4",
        "en": "put away",
        "zh": "把…收起来；储存",
        "phonetic": "",
        "emoji": "🩹",
        "syllables": [
          "put",
          "aw",
          "ay"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g6s1-u4-right",
        "unitId": "ji-g6s1-u4",
        "en": "right",
        "zh": "右；正确的",
        "phonetic": "/raɪt/",
        "emoji": "🩹",
        "syllables": [
          "rig",
          "ht"
        ],
        "tricky": "igh"
      },
      {
        "id": "ji-g6s1-u4-rule",
        "unitId": "ji-g6s1-u4",
        "en": "rule",
        "zh": "统治；规则",
        "phonetic": "/ruːl/",
        "emoji": "🩹",
        "syllables": [
          "ru",
          "le"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g6s1-u4-safe",
        "unitId": "ji-g6s1-u4",
        "en": "safe",
        "zh": "保险箱；冷藏室",
        "phonetic": "/seɪf/",
        "emoji": "🩹",
        "syllables": [
          "sa",
          "fe"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s1-u4-stay",
        "unitId": "ji-g6s1-u4",
        "en": "stay",
        "zh": "逗留；停止",
        "phonetic": "/steɪ/",
        "emoji": "🩹",
        "syllables": [
          "st",
          "ay"
        ],
        "tricky": "ay"
      },
      {
        "id": "ji-g6s1-u4-stitch",
        "unitId": "ji-g6s1-u4",
        "en": "stitch",
        "zh": "针脚；线迹",
        "phonetic": "/stɪtʃ/",
        "emoji": "🩹",
        "syllables": [
          "sti",
          "tch"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g6s1-u4-swimming",
        "unitId": "ji-g6s1-u4",
        "en": "swimming",
        "zh": "游泳；目眩",
        "phonetic": "/ˈswɪmɪŋ/",
        "emoji": "🩹",
        "syllables": [
          "sw",
          "imm",
          "ing"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g6s1-u4-take-care",
        "unitId": "ji-g6s1-u4",
        "en": "take care",
        "zh": "当心；留心",
        "phonetic": "",
        "emoji": "🩹",
        "syllables": [
          "ta",
          "ke",
          "ca",
          "re"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s1-u4-understand",
        "unitId": "ji-g6s1-u4",
        "en": "understand",
        "zh": "理解；懂得",
        "phonetic": "/ˌʌndərˈstænd/",
        "emoji": "🩹",
        "syllables": [
          "und",
          "ers",
          "tand"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g6s1-u4-unhappy",
        "unitId": "ji-g6s1-u4",
        "en": "unhappy",
        "zh": "不快乐的；不幸福的",
        "phonetic": "/ʌnˈhæpi/",
        "emoji": "🩹",
        "syllables": [
          "un",
          "ha",
          "ppy"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g6s1-u4-village",
        "unitId": "ji-g6s1-u4",
        "en": "village",
        "zh": "村庄；村民",
        "phonetic": "/ˈvɪlɪdʒ/",
        "emoji": "🩹",
        "syllables": [
          "vill",
          "a",
          "ge"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g6s1-u4-well",
        "unitId": "ji-g6s1-u4",
        "en": "well",
        "zh": "好；健康",
        "phonetic": "/wel/",
        "emoji": "🩹",
        "syllables": [
          "we",
          "ll"
        ],
        "tricky": "e"
      }
    ]
  },
  {
    "id": "ji-g6s1-u5",
    "edition": "joinin",
    "grade": "g6s1",
    "gradeLabel": "六年级上册",
    "unitLabel": "Unit 5",
    "title": "保护珍稀兽",
    "icon": "🦏",
    "themeColor": "#A55EEA",
    "bossSkin": "boss_octo",
    "bossName": "深海章鱼机甲王",
    "sticker": {
      "id": "st-ji-g6s1-u5",
      "name": "自然守护神",
      "icon": "🦏",
      "desc": "攻克 Join In 六年级上册 Unit 5《保护珍稀兽》解锁"
    },
    "words": [
      {
        "id": "ji-g6s1-u5-anyone",
        "unitId": "ji-g6s1-u5",
        "en": "anyone",
        "zh": "任何人；任何一个",
        "phonetic": "/ˈeniwʌn/",
        "emoji": "🦏",
        "syllables": [
          "anyo",
          "ne"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s1-u5-bamboo",
        "unitId": "ji-g6s1-u5",
        "en": "bamboo",
        "zh": "竹；竹子",
        "phonetic": "/ˌbæmˈbuː/",
        "emoji": "🦏",
        "syllables": [
          "bamb",
          "oo"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s1-u5-black-rhino",
        "unitId": "ji-g6s1-u5",
        "en": "black rhino",
        "zh": "黑犀牛",
        "phonetic": "",
        "emoji": "⬛",
        "syllables": [
          "bla",
          "ck",
          "rhi",
          "no"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s1-u5-danger",
        "unitId": "ji-g6s1-u5",
        "en": "danger",
        "zh": "危险",
        "phonetic": "/ˈdeɪndʒər/",
        "emoji": "🦏",
        "syllables": [
          "dang",
          "er"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s1-u5-dig",
        "unitId": "ji-g6s1-u5",
        "en": "dig",
        "zh": "戳；刺",
        "phonetic": "/dɪɡ/",
        "emoji": "🦏",
        "syllables": [
          "d",
          "ig"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g6s1-u5-dirty",
        "unitId": "ji-g6s1-u5",
        "en": "dirty",
        "zh": "脏的",
        "phonetic": "/ˈdɜːrti/",
        "emoji": "🦏",
        "syllables": [
          "dir",
          "ty"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g6s1-u5-fur",
        "unitId": "ji-g6s1-u5",
        "en": "fur",
        "zh": "毛皮",
        "phonetic": "/fɜːr/",
        "emoji": "🦏",
        "syllables": [
          "f",
          "ur"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g6s1-u5-grass",
        "unitId": "ji-g6s1-u5",
        "en": "grass",
        "zh": "草；草地",
        "phonetic": "/ɡræs/",
        "emoji": "🌸",
        "syllables": [
          "gra",
          "ss"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s1-u5-have-a-look",
        "unitId": "ji-g6s1-u5",
        "en": "have a look",
        "zh": "看一看",
        "phonetic": "",
        "emoji": "🦏",
        "syllables": [
          "ha",
          "ve",
          "a",
          "lo",
          "ok"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s1-u5-horn",
        "unitId": "ji-g6s1-u5",
        "en": "horn",
        "zh": "喇叭；号角",
        "phonetic": "/hɔːrn/",
        "emoji": "🦏",
        "syllables": [
          "ho",
          "rn"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g6s1-u5-kill",
        "unitId": "ji-g6s1-u5",
        "en": "kill",
        "zh": "使终止；抵消",
        "phonetic": "/kɪl/",
        "emoji": "🦏",
        "syllables": [
          "ki",
          "ll"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g6s1-u5-kingfisher",
        "unitId": "ji-g6s1-u5",
        "en": "kingfisher",
        "zh": "翠鸟；鱼狗",
        "phonetic": "/ˈkɪŋfɪʃər/",
        "emoji": "🦏",
        "syllables": [
          "king",
          "fish",
          "er"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g6s1-u5-leaf",
        "unitId": "ji-g6s1-u5",
        "en": "leaf",
        "zh": "树叶",
        "phonetic": "/liːf/",
        "emoji": "🍁",
        "syllables": [
          "le",
          "af"
        ],
        "tricky": "ea"
      },
      {
        "id": "ji-g6s1-u5-medicine",
        "unitId": "ji-g6s1-u5",
        "en": "medicine",
        "zh": "药；医学",
        "phonetic": "/ˈmedɪsn/",
        "emoji": "🦏",
        "syllables": [
          "me",
          "di",
          "cine"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g6s1-u5-mud",
        "unitId": "ji-g6s1-u5",
        "en": "mud",
        "zh": "弄脏；用泥涂",
        "phonetic": "/mʌd/",
        "emoji": "🦏",
        "syllables": [
          "m",
          "ud"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g6s1-u5-nest",
        "unitId": "ji-g6s1-u5",
        "en": "nest",
        "zh": "巢；窝",
        "phonetic": "/nest/",
        "emoji": "🦏",
        "syllables": [
          "ne",
          "st"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g6s1-u5-part",
        "unitId": "ji-g6s1-u5",
        "en": "part",
        "zh": "部分",
        "phonetic": "/pɑːrt/",
        "emoji": "🦏",
        "syllables": [
          "pa",
          "rt"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s1-u5-rhino",
        "unitId": "ji-g6s1-u5",
        "en": "rhino",
        "zh": "犀牛；钱",
        "phonetic": "/ˈraɪnoʊ/",
        "emoji": "🦏",
        "syllables": [
          "rhi",
          "no"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g6s1-u5-riverbank",
        "unitId": "ji-g6s1-u5",
        "en": "riverbank",
        "zh": "河堤",
        "phonetic": "/ˈrɪvərbæŋk/",
        "emoji": "🦏",
        "syllables": [
          "ri",
          "verb",
          "ank"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g6s1-u5-save",
        "unitId": "ji-g6s1-u5",
        "en": "save",
        "zh": "除...之外；救援",
        "phonetic": "/seɪv/",
        "emoji": "🦏",
        "syllables": [
          "sa",
          "ve"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s1-u5-so",
        "unitId": "ji-g6s1-u5",
        "en": "so",
        "zh": "这么；所以",
        "phonetic": "/soʊ/",
        "emoji": "🦏",
        "syllables": [
          "so"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g6s1-u5-south-china-tiger",
        "unitId": "ji-g6s1-u5",
        "en": "South China Tiger",
        "zh": "华南虎",
        "phonetic": "",
        "emoji": "🐯",
        "syllables": [
          "Sou",
          "th",
          "Chi",
          "na",
          "Ti",
          "ger"
        ],
        "tricky": "ou"
      },
      {
        "id": "ji-g6s1-u5-sweet",
        "unitId": "ji-g6s1-u5",
        "en": "sweet",
        "zh": "糖果；乐趣",
        "phonetic": "/swiːt/",
        "emoji": "🍬",
        "syllables": [
          "swe",
          "et"
        ],
        "tricky": "ee"
      },
      {
        "id": "ji-g6s1-u5-web",
        "unitId": "ji-g6s1-u5",
        "en": "web",
        "zh": "网；卷筒纸",
        "phonetic": "/web/",
        "emoji": "🦏",
        "syllables": [
          "w",
          "eb"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g6s1-u5-work",
        "unitId": "ji-g6s1-u5",
        "en": "work",
        "zh": "工作",
        "phonetic": "/wɜːrk/",
        "emoji": "🦏",
        "syllables": [
          "wo",
          "rk"
        ],
        "tricky": "o"
      }
    ]
  },
  {
    "id": "ji-g6s1-u6",
    "edition": "joinin",
    "grade": "g6s1",
    "gradeLabel": "六年级上册",
    "unitLabel": "Unit 6",
    "title": "梦想俱乐部",
    "icon": "📷",
    "themeColor": "#00D2D3",
    "bossSkin": "boss_dino",
    "bossName": "积木暴龙霸王",
    "sticker": {
      "id": "st-ji-g6s1-u6",
      "name": "社团人气王",
      "icon": "📷",
      "desc": "攻克 Join In 六年级上册 Unit 6《梦想俱乐部》解锁"
    },
    "words": [
      {
        "id": "ji-g6s1-u6-american",
        "unitId": "ji-g6s1-u6",
        "en": "American",
        "zh": "美国的；美国人",
        "phonetic": "/əˈmerɪkən/",
        "emoji": "📷",
        "syllables": [
          "Ame",
          "ri",
          "can"
        ],
        "tricky": "A"
      },
      {
        "id": "ji-g6s1-u6-band",
        "unitId": "ji-g6s1-u6",
        "en": "band",
        "zh": "乐队",
        "phonetic": "/bænd/",
        "emoji": "🎵",
        "syllables": [
          "ba",
          "nd"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s1-u6-bookshop",
        "unitId": "ji-g6s1-u6",
        "en": "bookshop",
        "zh": "书店",
        "phonetic": "/ˈbʊkʃɑːp/",
        "emoji": "📖",
        "syllables": [
          "bo",
          "oks",
          "hop"
        ],
        "tricky": "oo"
      },
      {
        "id": "ji-g6s1-u6-camera",
        "unitId": "ji-g6s1-u6",
        "en": "camera",
        "zh": "照相机；摄影机",
        "phonetic": "/ˈkæm(ə)rə/",
        "emoji": "🎬",
        "syllables": [
          "ca",
          "me",
          "ra"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s1-u6-cd",
        "unitId": "ji-g6s1-u6",
        "en": "CD",
        "zh": "光盘",
        "phonetic": "/ˌsiː ˈdiː/",
        "emoji": "💻",
        "syllables": [
          "CD"
        ],
        "tricky": "C"
      },
      {
        "id": "ji-g6s1-u6-cd-player",
        "unitId": "ji-g6s1-u6",
        "en": "CD player",
        "zh": "CD 播放器",
        "phonetic": "",
        "emoji": "💻",
        "syllables": [
          "CD",
          "pla",
          "yer"
        ],
        "tricky": "ay"
      },
      {
        "id": "ji-g6s1-u6-chicken",
        "unitId": "ji-g6s1-u6",
        "en": "chicken",
        "zh": "鸡肉；小鸡",
        "phonetic": "/ˈtʃɪkɪn/",
        "emoji": "🐔",
        "syllables": [
          "ch",
          "ic",
          "ken"
        ],
        "tricky": "ch"
      },
      {
        "id": "ji-g6s1-u6-club",
        "unitId": "ji-g6s1-u6",
        "en": "club",
        "zh": "俱乐部；社团",
        "phonetic": "/klʌb/",
        "emoji": "📷",
        "syllables": [
          "cl",
          "ub"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g6s1-u6-cute",
        "unitId": "ji-g6s1-u6",
        "en": "cute",
        "zh": "可爱的；漂亮的",
        "phonetic": "/kjuːt/",
        "emoji": "📷",
        "syllables": [
          "cu",
          "te"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g6s1-u6-dream",
        "unitId": "ji-g6s1-u6",
        "en": "dream",
        "zh": "梦；梦想",
        "phonetic": "/driːm/",
        "emoji": "🛋️",
        "syllables": [
          "dre",
          "am"
        ],
        "tricky": "ea"
      },
      {
        "id": "ji-g6s1-u6-each-other",
        "unitId": "ji-g6s1-u6",
        "en": "each other",
        "zh": "彼此",
        "phonetic": "",
        "emoji": "📷",
        "syllables": [
          "ea",
          "ch",
          "oth",
          "er"
        ],
        "tricky": "ea"
      },
      {
        "id": "ji-g6s1-u6-feed",
        "unitId": "ji-g6s1-u6",
        "en": "feed",
        "zh": "饲料；饲养",
        "phonetic": "/fiːd/",
        "emoji": "📷",
        "syllables": [
          "fe",
          "ed"
        ],
        "tricky": "ee"
      },
      {
        "id": "ji-g6s1-u6-forever",
        "unitId": "ji-g6s1-u6",
        "en": "forever",
        "zh": "永远；不断地",
        "phonetic": "/fərˈevər/",
        "emoji": "📷",
        "syllables": [
          "fo",
          "re",
          "ver"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g6s1-u6-grown-up",
        "unitId": "ji-g6s1-u6",
        "en": "grown-up",
        "zh": "成年人；成熟的",
        "phonetic": "/'ɡrəun'ʌp/",
        "emoji": "📷",
        "syllables": [
          "grown-up"
        ],
        "tricky": "ow"
      },
      {
        "id": "ji-g6s1-u6-hobby",
        "unitId": "ji-g6s1-u6",
        "en": "hobby",
        "zh": "嗜好；业余爱好",
        "phonetic": "/ˈhɑːbi/",
        "emoji": "📷",
        "syllables": [
          "hob",
          "by"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g6s1-u6-job",
        "unitId": "ji-g6s1-u6",
        "en": "job",
        "zh": "工作；职业",
        "phonetic": "/dʒɑːb/",
        "emoji": "📷",
        "syllables": [
          "j",
          "ob"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g6s1-u6-little",
        "unitId": "ji-g6s1-u6",
        "en": "little",
        "zh": "小的；很少的",
        "phonetic": "/ˈlɪtl/",
        "emoji": "📷",
        "syllables": [
          "litt",
          "le"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g6s1-u6-mango",
        "unitId": "ji-g6s1-u6",
        "en": "mango",
        "zh": "芒果",
        "phonetic": "/ˈmæŋɡoʊ/",
        "emoji": "📷",
        "syllables": [
          "man",
          "go"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s1-u6-national",
        "unitId": "ji-g6s1-u6",
        "en": "national",
        "zh": "国家的；国民的",
        "phonetic": "/ˈnæʃnəl/",
        "emoji": "📷",
        "syllables": [
          "na",
          "tio",
          "nal"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s1-u6-near",
        "unitId": "ji-g6s1-u6",
        "en": "near",
        "zh": "在……附近",
        "phonetic": "/nɪr/",
        "emoji": "📷",
        "syllables": [
          "ne",
          "ar"
        ],
        "tricky": "ear"
      },
      {
        "id": "ji-g6s1-u6-once",
        "unitId": "ji-g6s1-u6",
        "en": "once",
        "zh": "一次；曾经",
        "phonetic": "/wʌns/",
        "emoji": "📷",
        "syllables": [
          "on",
          "ce"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g6s1-u6-own",
        "unitId": "ji-g6s1-u6",
        "en": "own",
        "zh": "拥有；承认",
        "phonetic": "/oʊn/",
        "emoji": "📷",
        "syllables": [
          "o",
          "wn"
        ],
        "tricky": "ow"
      },
      {
        "id": "ji-g6s1-u6-peace",
        "unitId": "ji-g6s1-u6",
        "en": "peace",
        "zh": "和平；平静",
        "phonetic": "/piːs/",
        "emoji": "📷",
        "syllables": [
          "pea",
          "ce"
        ],
        "tricky": "ea"
      },
      {
        "id": "ji-g6s1-u6-photograph",
        "unitId": "ji-g6s1-u6",
        "en": "photograph",
        "zh": "照片；相片",
        "phonetic": "/ˈfoʊtəɡræf/",
        "emoji": "📷",
        "syllables": [
          "pho",
          "togr",
          "aph"
        ],
        "tricky": "ph"
      },
      {
        "id": "ji-g6s1-u6-player",
        "unitId": "ji-g6s1-u6",
        "en": "player",
        "zh": "运动员；比赛者",
        "phonetic": "/ˈpleɪər/",
        "emoji": "📷",
        "syllables": [
          "pla",
          "yer"
        ],
        "tricky": "ay"
      },
      {
        "id": "ji-g6s1-u6-poor",
        "unitId": "ji-g6s1-u6",
        "en": "poor",
        "zh": "贫穷的；可怜的",
        "phonetic": "/pʊr/",
        "emoji": "📷",
        "syllables": [
          "po",
          "or"
        ],
        "tricky": "oor"
      },
      {
        "id": "ji-g6s1-u6-poverty",
        "unitId": "ji-g6s1-u6",
        "en": "poverty",
        "zh": "贫困；困难",
        "phonetic": "/ˈpɑːvərti/",
        "emoji": "📷",
        "syllables": [
          "po",
          "ve",
          "rty"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g6s1-u6-precious",
        "unitId": "ji-g6s1-u6",
        "en": "precious",
        "zh": "宝贵的；珍贵的",
        "phonetic": "/ˈpreʃəs/",
        "emoji": "📷",
        "syllables": [
          "pr",
          "eci",
          "ous"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g6s1-u6-signature",
        "unitId": "ji-g6s1-u6",
        "en": "signature",
        "zh": "署名；签名",
        "phonetic": "/ˈsɪɡnətʃər/",
        "emoji": "📷",
        "syllables": [
          "sign",
          "atu",
          "re"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g6s1-u6-soccer",
        "unitId": "ji-g6s1-u6",
        "en": "soccer",
        "zh": "英式足球；足球",
        "phonetic": "/ˈsɑːkər/",
        "emoji": "📷",
        "syllables": [
          "socc",
          "er"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g6s1-u6-sorrow",
        "unitId": "ji-g6s1-u6",
        "en": "sorrow",
        "zh": "悲伤；懊悔",
        "phonetic": "/ˈsɑːroʊ/",
        "emoji": "📷",
        "syllables": [
          "sorr",
          "ow"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g6s1-u6-war",
        "unitId": "ji-g6s1-u6",
        "en": "war",
        "zh": "战争；斗争",
        "phonetic": "/wɔːr/",
        "emoji": "📷",
        "syllables": [
          "w",
          "ar"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s1-u6-without",
        "unitId": "ji-g6s1-u6",
        "en": "without",
        "zh": "没有；超过",
        "phonetic": "/wɪˈðaʊt/",
        "emoji": "📷",
        "syllables": [
          "wi",
          "th",
          "out"
        ],
        "tricky": "i"
      }
    ]
  },
  {
    "id": "ji-g6s1-u7",
    "edition": "joinin",
    "grade": "g6s1",
    "gradeLabel": "六年级上册",
    "unitLabel": "拓展篇",
    "title": "旅行应急包",
    "icon": "🏨",
    "themeColor": "#FF9FF3",
    "bossSkin": "boss_dj",
    "bossName": "DJ 墨水大魔王",
    "sticker": {
      "id": "st-ji-g6s1-u7",
      "name": "应急小行家",
      "icon": "🏨",
      "desc": "攻克 Join In 六年级上册 拓展篇《旅行应急包》解锁"
    },
    "words": [
      {
        "id": "ji-g6s1-u7-hotel",
        "unitId": "ji-g6s1-u7",
        "en": "hotel",
        "zh": "旅馆；酒店",
        "phonetic": "/hoʊˈtel/",
        "emoji": "🏰",
        "syllables": [
          "ho",
          "tel"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g6s1-u7-plaster",
        "unitId": "ji-g6s1-u7",
        "en": "plaster",
        "zh": "创可贴",
        "phonetic": "/ˈplæstər/",
        "emoji": "🩺",
        "syllables": [
          "pl",
          "as",
          "ter"
        ],
        "tricky": "a"
      }
    ]
  },
  {
    "id": "ji-g6s2-u0",
    "edition": "joinin",
    "grade": "g6s2",
    "gradeLabel": "六年级下册",
    "unitLabel": "Starter",
    "title": "西部牛仔风",
    "icon": "🤠",
    "themeColor": "#F368E0",
    "bossSkin": "boss_octo",
    "bossName": "深海章鱼机甲王",
    "sticker": {
      "id": "st-ji-g6s2-u0",
      "name": "牛仔神射手",
      "icon": "🤠",
      "desc": "攻克 Join In 六年级下册 Starter《西部牛仔风》解锁"
    },
    "words": [
      {
        "id": "ji-g6s2-u0-blink",
        "unitId": "ji-g6s2-u0",
        "en": "blink",
        "zh": "眨眼",
        "phonetic": "/blɪŋk/",
        "emoji": "🤠",
        "syllables": [
          "bli",
          "nk"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g6s2-u0-boss",
        "unitId": "ji-g6s2-u0",
        "en": "boss",
        "zh": "老板；首领",
        "phonetic": "/bɔːs/",
        "emoji": "🤠",
        "syllables": [
          "bo",
          "ss"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g6s2-u0-cowboy",
        "unitId": "ji-g6s2-u0",
        "en": "cowboy",
        "zh": "牛仔",
        "phonetic": "/ˈkaʊbɔɪ/",
        "emoji": "🤠",
        "syllables": [
          "cowb",
          "oy"
        ],
        "tricky": "ow"
      },
      {
        "id": "ji-g6s2-u0-for-now",
        "unitId": "ji-g6s2-u0",
        "en": "for now",
        "zh": "暂时；目前",
        "phonetic": "",
        "emoji": "🤠",
        "syllables": [
          "for",
          "now"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g6s2-u0-pilot",
        "unitId": "ji-g6s2-u0",
        "en": "pilot",
        "zh": "飞行员",
        "phonetic": "/ˈpaɪlət/",
        "emoji": "✈️",
        "syllables": [
          "pi",
          "lot"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g6s2-u0-pm",
        "unitId": "ji-g6s2-u0",
        "en": "pm",
        "zh": "下午",
        "phonetic": "/ˌpiː ˈem/",
        "emoji": "🤠",
        "syllables": [
          "pm"
        ],
        "tricky": "p"
      },
      {
        "id": "ji-g6s2-u0-pony",
        "unitId": "ji-g6s2-u0",
        "en": "pony",
        "zh": "小马",
        "phonetic": "/ˈpoʊni/",
        "emoji": "🐴",
        "syllables": [
          "po",
          "ny"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g6s2-u0-really",
        "unitId": "ji-g6s2-u0",
        "en": "really",
        "zh": "真的",
        "phonetic": "/ˈriːəli/",
        "emoji": "🤠",
        "syllables": [
          "rea",
          "lly"
        ],
        "tricky": "ea"
      },
      {
        "id": "ji-g6s2-u0-spacecraft",
        "unitId": "ji-g6s2-u0",
        "en": "spacecraft",
        "zh": "宇宙飞船；航天器",
        "phonetic": "/ˈspeɪskræft/",
        "emoji": "🤠",
        "syllables": [
          "spa",
          "cecr",
          "aft"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s2-u0-supersonic",
        "unitId": "ji-g6s2-u0",
        "en": "supersonic",
        "zh": "超音速；超声波",
        "phonetic": "/ˌsuːpərˈsɑːnɪk/",
        "emoji": "🤠",
        "syllables": [
          "su",
          "pers",
          "onic"
        ],
        "tricky": "u"
      }
    ]
  },
  {
    "id": "ji-g6s2-u1",
    "edition": "joinin",
    "grade": "g6s2",
    "gradeLabel": "六年级下册",
    "unitLabel": "Unit 1",
    "title": "澳洲奇趣录",
    "icon": "🦘",
    "themeColor": "#FF9F43",
    "bossSkin": "boss_dino",
    "bossName": "积木暴龙霸王",
    "sticker": {
      "id": "st-ji-g6s2-u1",
      "name": "澳洲探索家",
      "icon": "🦘",
      "desc": "攻克 Join In 六年级下册 Unit 1《澳洲奇趣录》解锁"
    },
    "words": [
      {
        "id": "ji-g6s2-u1-auntie",
        "unitId": "ji-g6s2-u1",
        "en": "auntie",
        "zh": "阿姨；姑姑",
        "phonetic": "/ˈænti/",
        "emoji": "🦘",
        "syllables": [
          "aunt",
          "ie"
        ],
        "tricky": "au"
      },
      {
        "id": "ji-g6s2-u1-australia-day",
        "unitId": "ji-g6s2-u1",
        "en": "Australia Day",
        "zh": "澳大利亚日",
        "phonetic": "",
        "emoji": "📅",
        "syllables": [
          "Aust",
          "ra",
          "lia",
          "Day"
        ],
        "tricky": "Au"
      },
      {
        "id": "ji-g6s2-u1-australian",
        "unitId": "ji-g6s2-u1",
        "en": "Australian",
        "zh": "澳大利亚的",
        "phonetic": "/ɔːˈstreɪliən/",
        "emoji": "🦘",
        "syllables": [
          "Aust",
          "ra",
          "lian"
        ],
        "tricky": "Au"
      },
      {
        "id": "ji-g6s2-u1-baby",
        "unitId": "ji-g6s2-u1",
        "en": "baby",
        "zh": "婴儿；婴孩",
        "phonetic": "/ˈbeɪbi/",
        "emoji": "👨‍👩‍👧",
        "syllables": [
          "ba",
          "by"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s2-u1-canberra",
        "unitId": "ji-g6s2-u1",
        "en": "Canberra",
        "zh": "堪培拉",
        "phonetic": "/ˈkænbərəˌˈkænberə/",
        "emoji": "🦘",
        "syllables": [
          "Ca",
          "nbe",
          "rra"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s2-u1-climb",
        "unitId": "ji-g6s2-u1",
        "en": "climb",
        "zh": "爬；攀登",
        "phonetic": "/klaɪm/",
        "emoji": "🦘",
        "syllables": [
          "cli",
          "mb"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g6s2-u1-fact",
        "unitId": "ji-g6s2-u1",
        "en": "fact",
        "zh": "事实",
        "phonetic": "/fækt/",
        "emoji": "🦘",
        "syllables": [
          "fa",
          "ct"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s2-u1-friendly",
        "unitId": "ji-g6s2-u1",
        "en": "friendly",
        "zh": "友好的；亲切的",
        "phonetic": "/ˈfrendli/",
        "emoji": "🦘",
        "syllables": [
          "fr",
          "ien",
          "dly"
        ],
        "tricky": "ie"
      },
      {
        "id": "ji-g6s2-u1-koala",
        "unitId": "ji-g6s2-u1",
        "en": "koala",
        "zh": "树袋熊；无尾熊",
        "phonetic": "/koʊˈɑːlə/",
        "emoji": "🦘",
        "syllables": [
          "koa",
          "la"
        ],
        "tricky": "oa"
      },
      {
        "id": "ji-g6s2-u1-little",
        "unitId": "ji-g6s2-u1",
        "en": "little",
        "zh": "小的；很少的",
        "phonetic": "/ˈlɪtl/",
        "emoji": "🦘",
        "syllables": [
          "litt",
          "le"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g6s2-u1-outgoing",
        "unitId": "ji-g6s2-u1",
        "en": "outgoing",
        "zh": "对人友好的；开朗的",
        "phonetic": "/ˈaʊtɡoʊɪŋ/",
        "emoji": "🦘",
        "syllables": [
          "ou",
          "tgo",
          "ing"
        ],
        "tricky": "ou"
      },
      {
        "id": "ji-g6s2-u1-sixth",
        "unitId": "ji-g6s2-u1",
        "en": "sixth",
        "zh": "月的第六日；第六个",
        "phonetic": "/sɪksθ/",
        "emoji": "🦘",
        "syllables": [
          "six",
          "th"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g6s2-u1-spring-festival",
        "unitId": "ji-g6s2-u1",
        "en": "Spring Festival",
        "zh": "春节",
        "phonetic": "",
        "emoji": "🌸",
        "syllables": [
          "Spr",
          "ing",
          "Fest",
          "i",
          "val"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g6s2-u1-tail",
        "unitId": "ji-g6s2-u1",
        "en": "tail",
        "zh": "尾巴；踪迹",
        "phonetic": "/teɪl/",
        "emoji": "🦘",
        "syllables": [
          "ta",
          "il"
        ],
        "tricky": "ai"
      }
    ]
  },
  {
    "id": "ji-g6s2-u2",
    "edition": "joinin",
    "grade": "g6s2",
    "gradeLabel": "六年级下册",
    "unitLabel": "Unit 2",
    "title": "健康好体魄",
    "icon": "🍒",
    "themeColor": "#54A0FF",
    "bossSkin": "boss_dj",
    "bossName": "DJ 墨水大魔王",
    "sticker": {
      "id": "st-ji-g6s2-u2",
      "name": "健康小冠军",
      "icon": "🍒",
      "desc": "攻克 Join In 六年级下册 Unit 2《健康好体魄》解锁"
    },
    "words": [
      {
        "id": "ji-g6s2-u2-active",
        "unitId": "ji-g6s2-u2",
        "en": "active",
        "zh": "主动语态；积极分子",
        "phonetic": "/ˈæktɪv/",
        "emoji": "🍒",
        "syllables": [
          "act",
          "i",
          "ve"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s2-u2-celery",
        "unitId": "ji-g6s2-u2",
        "en": "celery",
        "zh": "芹菜",
        "phonetic": "/ˈseləri/",
        "emoji": "🥗",
        "syllables": [
          "ce",
          "le",
          "ry"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g6s2-u2-cherry",
        "unitId": "ji-g6s2-u2",
        "en": "cherry",
        "zh": "樱桃；樱桃树",
        "phonetic": "/ˈtʃeri/",
        "emoji": "🍓",
        "syllables": [
          "che",
          "rry"
        ],
        "tricky": "ch"
      },
      {
        "id": "ji-g6s2-u2-corn-on-the-cob",
        "unitId": "ji-g6s2-u2",
        "en": "corn-on-the-cob",
        "zh": "玉米棒",
        "phonetic": "/ˌkɔːrn ɑːn ðə ˈkɑːb/",
        "emoji": "🥗",
        "syllables": [
          "corn-on-the-cob"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g6s2-u2-fit",
        "unitId": "ji-g6s2-u2",
        "en": "fit",
        "zh": "健康的；适合",
        "phonetic": "/fɪt/",
        "emoji": "🍒",
        "syllables": [
          "f",
          "it"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g6s2-u2-glass",
        "unitId": "ji-g6s2-u2",
        "en": "glass",
        "zh": "玻璃杯；眼镜",
        "phonetic": "/ɡlæs/",
        "emoji": "🍒",
        "syllables": [
          "gla",
          "ss"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s2-u2-habit",
        "unitId": "ji-g6s2-u2",
        "en": "habit",
        "zh": "习惯",
        "phonetic": "/ˈhæbɪt/",
        "emoji": "🍒",
        "syllables": [
          "ha",
          "bit"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s2-u2-health",
        "unitId": "ji-g6s2-u2",
        "en": "health",
        "zh": "健康",
        "phonetic": "/helθ/",
        "emoji": "🍒",
        "syllables": [
          "hea",
          "lth"
        ],
        "tricky": "ea"
      },
      {
        "id": "ji-g6s2-u2-healthy",
        "unitId": "ji-g6s2-u2",
        "en": "healthy",
        "zh": "健康的",
        "phonetic": "/ˈhelθi/",
        "emoji": "🍒",
        "syllables": [
          "he",
          "al",
          "thy"
        ],
        "tricky": "ea"
      },
      {
        "id": "ji-g6s2-u2-kind",
        "unitId": "ji-g6s2-u2",
        "en": "kind",
        "zh": "和蔼的；种类",
        "phonetic": "/kaɪnd/",
        "emoji": "🍒",
        "syllables": [
          "ki",
          "nd"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g6s2-u2-look-after",
        "unitId": "ji-g6s2-u2",
        "en": "look after",
        "zh": "照看；照顾",
        "phonetic": "/lʊk ˈæftər/",
        "emoji": "🍒",
        "syllables": [
          "lo",
          "ok",
          "aft",
          "er"
        ],
        "tricky": "oo"
      },
      {
        "id": "ji-g6s2-u2-memory",
        "unitId": "ji-g6s2-u2",
        "en": "memory",
        "zh": "记忆；记忆力",
        "phonetic": "/ˈmeməri/",
        "emoji": "🍒",
        "syllables": [
          "me",
          "mo",
          "ry"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g6s2-u2-not-at-all",
        "unitId": "ji-g6s2-u2",
        "en": "not ... at all",
        "zh": "一点也不",
        "phonetic": "",
        "emoji": "🍒",
        "syllables": [
          "not",
          "at",
          "all"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g6s2-u2-own",
        "unitId": "ji-g6s2-u2",
        "en": "own",
        "zh": "拥有；承认",
        "phonetic": "/oʊn/",
        "emoji": "🍒",
        "syllables": [
          "o",
          "wn"
        ],
        "tricky": "ow"
      },
      {
        "id": "ji-g6s2-u2-plenty",
        "unitId": "ji-g6s2-u2",
        "en": "plenty",
        "zh": "丰富；大量",
        "phonetic": "/ˈplenti/",
        "emoji": "🍒",
        "syllables": [
          "ple",
          "nty"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g6s2-u2-plenty-of",
        "unitId": "ji-g6s2-u2",
        "en": "plenty of",
        "zh": "很多的",
        "phonetic": "",
        "emoji": "🍒",
        "syllables": [
          "ple",
          "nty",
          "of"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g6s2-u2-protein",
        "unitId": "ji-g6s2-u2",
        "en": "protein",
        "zh": "蛋白质；朊",
        "phonetic": "/ˈproʊtiːn/",
        "emoji": "🍒",
        "syllables": [
          "pr",
          "ot",
          "ein"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g6s2-u2-stay",
        "unitId": "ji-g6s2-u2",
        "en": "stay",
        "zh": "逗留；停止",
        "phonetic": "/steɪ/",
        "emoji": "🍒",
        "syllables": [
          "st",
          "ay"
        ],
        "tricky": "ay"
      },
      {
        "id": "ji-g6s2-u2-string-bean",
        "unitId": "ji-g6s2-u2",
        "en": "string bean",
        "zh": "菜豆；豆荚",
        "phonetic": "/ˌstrɪŋ ˈbiːn/",
        "emoji": "🍒",
        "syllables": [
          "str",
          "ing",
          "be",
          "an"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g6s2-u2-sugar",
        "unitId": "ji-g6s2-u2",
        "en": "sugar",
        "zh": "糖；食糖",
        "phonetic": "/ˈʃʊɡər/",
        "emoji": "🍬",
        "syllables": [
          "su",
          "gar"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g6s2-u2-warm",
        "unitId": "ji-g6s2-u2",
        "en": "warm",
        "zh": "温暖的",
        "phonetic": "/wɔːrm/",
        "emoji": "☀️",
        "syllables": [
          "wa",
          "rm"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s2-u2-weight",
        "unitId": "ji-g6s2-u2",
        "en": "weight",
        "zh": "重量；重力",
        "phonetic": "/weɪt/",
        "emoji": "🍒",
        "syllables": [
          "wei",
          "ght"
        ],
        "tricky": "ei"
      },
      {
        "id": "ji-g6s2-u2-whole-grains",
        "unitId": "ji-g6s2-u2",
        "en": "whole grains",
        "zh": "全米的；全粒的",
        "phonetic": "",
        "emoji": "🍒",
        "syllables": [
          "who",
          "le",
          "gra",
          "ins"
        ],
        "tricky": "wh"
      }
    ]
  },
  {
    "id": "ji-g6s2-u3",
    "edition": "joinin",
    "grade": "g6s2",
    "gradeLabel": "六年级下册",
    "unitLabel": "Unit 3",
    "title": "奇幻冒险日记",
    "icon": "🪢",
    "themeColor": "#10AC84",
    "bossSkin": "boss_octo",
    "bossName": "深海章鱼机甲王",
    "sticker": {
      "id": "st-ji-g6s2-u3",
      "name": "日记小冒险",
      "icon": "🪢",
      "desc": "攻克 Join In 六年级下册 Unit 3《奇幻冒险日记》解锁"
    },
    "words": [
      {
        "id": "ji-g6s2-u3-diary",
        "unitId": "ji-g6s2-u3",
        "en": "diary",
        "zh": "日记",
        "phonetic": "/ˈdaɪəri/",
        "emoji": "📖",
        "syllables": [
          "dia",
          "ry"
        ],
        "tricky": "ia"
      },
      {
        "id": "ji-g6s2-u3-difficult",
        "unitId": "ji-g6s2-u3",
        "en": "difficult",
        "zh": "困难的；不随和的",
        "phonetic": "/ˈdɪfɪkəlt/",
        "emoji": "🪢",
        "syllables": [
          "diff",
          "i",
          "cult"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g6s2-u3-flavour",
        "unitId": "ji-g6s2-u3",
        "en": "flavour",
        "zh": "味道；风味",
        "phonetic": "/ˈfleɪvər/",
        "emoji": "🪢",
        "syllables": [
          "fl",
          "av",
          "our"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s2-u3-gentleman",
        "unitId": "ji-g6s2-u3",
        "en": "gentleman",
        "zh": "绅士",
        "phonetic": "/ˈdʒent(ə)lmən/",
        "emoji": "🪢",
        "syllables": [
          "gent",
          "le",
          "man"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g6s2-u3-guide",
        "unitId": "ji-g6s2-u3",
        "en": "guide",
        "zh": "导游；向导",
        "phonetic": "/ɡaɪd/",
        "emoji": "🪢",
        "syllables": [
          "gui",
          "de"
        ],
        "tricky": "ui"
      },
      {
        "id": "ji-g6s2-u3-horrible",
        "unitId": "ji-g6s2-u3",
        "en": "horrible",
        "zh": "可怕的；讨厌的",
        "phonetic": "/ˈhɔːrəbl/",
        "emoji": "🪢",
        "syllables": [
          "ho",
          "rri",
          "ble"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g6s2-u3-lady",
        "unitId": "ji-g6s2-u3",
        "en": "lady",
        "zh": "女士",
        "phonetic": "/ˈleɪdi/",
        "emoji": "🪢",
        "syllables": [
          "la",
          "dy"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s2-u3-rope",
        "unitId": "ji-g6s2-u3",
        "en": "rope",
        "zh": "绳子",
        "phonetic": "/roʊp/",
        "emoji": "🪢",
        "syllables": [
          "ro",
          "pe"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g6s2-u3-saying",
        "unitId": "ji-g6s2-u3",
        "en": "saying",
        "zh": "话；谚语",
        "phonetic": "/ˈseɪɪŋ/",
        "emoji": "🪢",
        "syllables": [
          "say",
          "ing"
        ],
        "tricky": "ay"
      },
      {
        "id": "ji-g6s2-u3-share",
        "unitId": "ji-g6s2-u3",
        "en": "share",
        "zh": "份额；股份",
        "phonetic": "/ʃer/",
        "emoji": "🪢",
        "syllables": [
          "sha",
          "re"
        ],
        "tricky": "sh"
      },
      {
        "id": "ji-g6s2-u3-show",
        "unitId": "ji-g6s2-u3",
        "en": "show",
        "zh": "显示；表演",
        "phonetic": "/ʃoʊ/",
        "emoji": "🪢",
        "syllables": [
          "sh",
          "ow"
        ],
        "tricky": "sh"
      },
      {
        "id": "ji-g6s2-u3-strawberry",
        "unitId": "ji-g6s2-u3",
        "en": "strawberry",
        "zh": "草莓；草莓色",
        "phonetic": "/ˈstrɔːberi/",
        "emoji": "🍓",
        "syllables": [
          "str",
          "awb",
          "erry"
        ],
        "tricky": "aw"
      },
      {
        "id": "ji-g6s2-u3-tour",
        "unitId": "ji-g6s2-u3",
        "en": "tour",
        "zh": "旅游；旅行",
        "phonetic": "/tʊr/",
        "emoji": "🪢",
        "syllables": [
          "to",
          "ur"
        ],
        "tricky": "our"
      },
      {
        "id": "ji-g6s2-u3-vanilla",
        "unitId": "ji-g6s2-u3",
        "en": "vanilla",
        "zh": "香子兰；香草",
        "phonetic": "/vəˈnɪlə/",
        "emoji": "🪢",
        "syllables": [
          "va",
          "ni",
          "lla"
        ],
        "tricky": "a"
      }
    ]
  },
  {
    "id": "ji-g6s2-u4",
    "edition": "joinin",
    "grade": "g6s2",
    "gradeLabel": "六年级下册",
    "unitLabel": "Unit 4",
    "title": "勇敢成长季",
    "icon": "🎓",
    "themeColor": "#FF6B6B",
    "bossSkin": "boss_dino",
    "bossName": "积木暴龙霸王",
    "sticker": {
      "id": "st-ji-g6s2-u4",
      "name": "自信小先锋",
      "icon": "🎓",
      "desc": "攻克 Join In 六年级下册 Unit 4《勇敢成长季》解锁"
    },
    "words": [
      {
        "id": "ji-g6s2-u4-almost",
        "unitId": "ji-g6s2-u4",
        "en": "almost",
        "zh": "差不多；几乎",
        "phonetic": "/ˈɔːlmoʊst/",
        "emoji": "🎓",
        "syllables": [
          "alm",
          "ost"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s2-u4-around",
        "unitId": "ji-g6s2-u4",
        "en": "around",
        "zh": "四处；在…周围",
        "phonetic": "/əˈraʊnd/",
        "emoji": "🎓",
        "syllables": [
          "aro",
          "und"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s2-u4-blind",
        "unitId": "ji-g6s2-u4",
        "en": "blind",
        "zh": "盲的；失明的",
        "phonetic": "/blaɪnd/",
        "emoji": "🎓",
        "syllables": [
          "bli",
          "nd"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g6s2-u4-brave",
        "unitId": "ji-g6s2-u4",
        "en": "brave",
        "zh": "勇士；勇敢的",
        "phonetic": "/breɪv/",
        "emoji": "🎓",
        "syllables": [
          "bra",
          "ve"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s2-u4-camp",
        "unitId": "ji-g6s2-u4",
        "en": "camp",
        "zh": "野营；露营",
        "phonetic": "/kæmp/",
        "emoji": "⛺",
        "syllables": [
          "ca",
          "mp"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s2-u4-college",
        "unitId": "ji-g6s2-u4",
        "en": "college",
        "zh": "大学；学院",
        "phonetic": "/ˈkɑːlɪdʒ/",
        "emoji": "🎓",
        "syllables": [
          "coll",
          "e",
          "ge"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g6s2-u4-confident",
        "unitId": "ji-g6s2-u4",
        "en": "confident",
        "zh": "自信的",
        "phonetic": "/ˈkɑːnfɪdənt/",
        "emoji": "🎓",
        "syllables": [
          "conf",
          "i",
          "dent"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g6s2-u4-dead",
        "unitId": "ji-g6s2-u4",
        "en": "dead",
        "zh": "死去的；枯萎的",
        "phonetic": "/ded/",
        "emoji": "🎓",
        "syllables": [
          "de",
          "ad"
        ],
        "tricky": "ea"
      },
      {
        "id": "ji-g6s2-u4-deer",
        "unitId": "ji-g6s2-u4",
        "en": "deer",
        "zh": "鹿",
        "phonetic": "/dɪr/",
        "emoji": "🎓",
        "syllables": [
          "de",
          "er"
        ],
        "tricky": "ee"
      },
      {
        "id": "ji-g6s2-u4-die",
        "unitId": "ji-g6s2-u4",
        "en": "die",
        "zh": "冲模；钢模",
        "phonetic": "/daɪ/",
        "emoji": "🎓",
        "syllables": [
          "d",
          "ie"
        ],
        "tricky": "ie"
      },
      {
        "id": "ji-g6s2-u4-everything",
        "unitId": "ji-g6s2-u4",
        "en": "everything",
        "zh": "每件事；一切",
        "phonetic": "/ˈevriθɪŋ/",
        "emoji": "🎓",
        "syllables": [
          "eve",
          "ryth",
          "ing"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g6s2-u4-fight",
        "unitId": "ji-g6s2-u4",
        "en": "fight",
        "zh": "打架；战斗",
        "phonetic": "/faɪt/",
        "emoji": "🎓",
        "syllables": [
          "fig",
          "ht"
        ],
        "tricky": "igh"
      },
      {
        "id": "ji-g6s2-u4-footballer",
        "unitId": "ji-g6s2-u4",
        "en": "footballer",
        "zh": "足球运动员；橄榄球运动员",
        "phonetic": "/ˈfʊtbɔːlər/",
        "emoji": "🎓",
        "syllables": [
          "footb",
          "all",
          "er"
        ],
        "tricky": "oo"
      },
      {
        "id": "ji-g6s2-u4-forest",
        "unitId": "ji-g6s2-u4",
        "en": "forest",
        "zh": "森林",
        "phonetic": "/ˈfɔːrɪst/",
        "emoji": "🌸",
        "syllables": [
          "fo",
          "rest"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g6s2-u4-heart",
        "unitId": "ji-g6s2-u4",
        "en": "heart",
        "zh": "心脏；感情",
        "phonetic": "/hɑːrt/",
        "emoji": "🎓",
        "syllables": [
          "hea",
          "rt"
        ],
        "tricky": "ear"
      },
      {
        "id": "ji-g6s2-u4-hold-on",
        "unitId": "ji-g6s2-u4",
        "en": "hold on",
        "zh": "拉住；继续",
        "phonetic": "",
        "emoji": "🎓",
        "syllables": [
          "ho",
          "ld",
          "on"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g6s2-u4-hybrid-rice",
        "unitId": "ji-g6s2-u4",
        "en": "hybrid rice",
        "zh": "杂交水稻；杂交稻",
        "phonetic": "",
        "emoji": "🎓",
        "syllables": [
          "hybr",
          "id",
          "ri",
          "ce"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g6s2-u4-king",
        "unitId": "ji-g6s2-u4",
        "en": "king",
        "zh": "国王；最有势力者",
        "phonetic": "/kɪŋ/",
        "emoji": "🎓",
        "syllables": [
          "ki",
          "ng"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g6s2-u4-leave",
        "unitId": "ji-g6s2-u4",
        "en": "leave",
        "zh": "离开；留下",
        "phonetic": "/liːv/",
        "emoji": "🎓",
        "syllables": [
          "lea",
          "ve"
        ],
        "tricky": "ea"
      },
      {
        "id": "ji-g6s2-u4-move",
        "unitId": "ji-g6s2-u4",
        "en": "move",
        "zh": "移动；步骤",
        "phonetic": "/muːv/",
        "emoji": "🎓",
        "syllables": [
          "mo",
          "ve"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g6s2-u4-nottingham",
        "unitId": "ji-g6s2-u4",
        "en": "Nottingham",
        "zh": "诺丁汉",
        "phonetic": "/ˈnɑːtɪŋhæm/",
        "emoji": "🎓",
        "syllables": [
          "Nott",
          "ing",
          "ham"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g6s2-u4-shy",
        "unitId": "ji-g6s2-u4",
        "en": "shy",
        "zh": "害羞的",
        "phonetic": "/ʃaɪ/",
        "emoji": "🎓",
        "syllables": [
          "s",
          "hy"
        ],
        "tricky": "sh"
      },
      {
        "id": "ji-g6s2-u4-soldier",
        "unitId": "ji-g6s2-u4",
        "en": "soldier",
        "zh": "军人；兵蚁",
        "phonetic": "/ˈsoʊldʒər/",
        "emoji": "🎓",
        "syllables": [
          "so",
          "ld",
          "ier"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g6s2-u4-the-poor",
        "unitId": "ji-g6s2-u4",
        "en": "the poor",
        "zh": "穷苦人；贫民阶级",
        "phonetic": "",
        "emoji": "🎓",
        "syllables": [
          "the",
          "po",
          "or"
        ],
        "tricky": "th"
      },
      {
        "id": "ji-g6s2-u4-wise",
        "unitId": "ji-g6s2-u4",
        "en": "wise",
        "zh": "明智的；聪明的",
        "phonetic": "/waɪz/",
        "emoji": "🎓",
        "syllables": [
          "wi",
          "se"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g6s2-u4-woman",
        "unitId": "ji-g6s2-u4",
        "en": "woman",
        "zh": "妇女；女性",
        "phonetic": "/ˈwʊmən/",
        "emoji": "🎓",
        "syllables": [
          "wo",
          "man"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g6s2-u4-writer",
        "unitId": "ji-g6s2-u4",
        "en": "writer",
        "zh": "作家；作者",
        "phonetic": "/ˈraɪtər/",
        "emoji": "🎓",
        "syllables": [
          "wri",
          "ter"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g6s2-u4-young",
        "unitId": "ji-g6s2-u4",
        "en": "young",
        "zh": "年轻的",
        "phonetic": "/jʌŋ/",
        "emoji": "🎓",
        "syllables": [
          "you",
          "ng"
        ],
        "tricky": "ou"
      }
    ]
  },
  {
    "id": "ji-g6s2-u5",
    "edition": "joinin",
    "grade": "g6s2",
    "gradeLabel": "六年级下册",
    "unitLabel": "Unit 5",
    "title": "书虫阅读夜",
    "icon": "📚",
    "themeColor": "#A55EEA",
    "bossSkin": "boss_dj",
    "bossName": "DJ 墨水大魔王",
    "sticker": {
      "id": "st-ji-g6s2-u5",
      "name": "阅读小书虫",
      "icon": "📚",
      "desc": "攻克 Join In 六年级下册 Unit 5《书虫阅读夜》解锁"
    },
    "words": [
      {
        "id": "ji-g6s2-u5-bookworm",
        "unitId": "ji-g6s2-u5",
        "en": "bookworm",
        "zh": "小书虫；书迷",
        "phonetic": "/ˈbʊkwɜːrm/",
        "emoji": "📖",
        "syllables": [
          "bo",
          "okw",
          "orm"
        ],
        "tricky": "oo"
      },
      {
        "id": "ji-g6s2-u5-california",
        "unitId": "ji-g6s2-u5",
        "en": "California",
        "zh": "加利福尼亚",
        "phonetic": "/ˌkæləˈfɔːrniə/",
        "emoji": "📚",
        "syllables": [
          "Ca",
          "li",
          "fornia"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s2-u5-celebrate",
        "unitId": "ji-g6s2-u5",
        "en": "celebrate",
        "zh": "庆祝；举行",
        "phonetic": "/ˈselɪbreɪt/",
        "emoji": "🎉",
        "syllables": [
          "ce",
          "lebr",
          "ate"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g6s2-u5-competition",
        "unitId": "ji-g6s2-u5",
        "en": "competition",
        "zh": "比赛；竞赛",
        "phonetic": "/ˌkɑːmpəˈtɪʃn/",
        "emoji": "📚",
        "syllables": [
          "comp",
          "eti",
          "tion"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g6s2-u5-heroine",
        "unitId": "ji-g6s2-u5",
        "en": "heroine",
        "zh": "女英雄",
        "phonetic": "/ˈheroʊɪn/",
        "emoji": "📚",
        "syllables": [
          "he",
          "roi",
          "ne"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g6s2-u5-hood",
        "unitId": "ji-g6s2-u5",
        "en": "hood",
        "zh": "兜帽；风帽",
        "phonetic": "/hʊd/",
        "emoji": "🧢",
        "syllables": [
          "ho",
          "od"
        ],
        "tricky": "oo"
      },
      {
        "id": "ji-g6s2-u5-joy",
        "unitId": "ji-g6s2-u5",
        "en": "joy",
        "zh": "快乐；喜悦",
        "phonetic": "/dʒɔɪ/",
        "emoji": "😄",
        "syllables": [
          "j",
          "oy"
        ],
        "tricky": "oy"
      },
      {
        "id": "ji-g6s2-u5-nonsense",
        "unitId": "ji-g6s2-u5",
        "en": "nonsense",
        "zh": "胡说；没道理",
        "phonetic": "/ˈnɑːnsens/",
        "emoji": "📚",
        "syllables": [
          "no",
          "nse",
          "nse"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g6s2-u5-read",
        "unitId": "ji-g6s2-u5",
        "en": "read",
        "zh": "阅读；读物",
        "phonetic": "/riːd/",
        "emoji": "📖",
        "syllables": [
          "re",
          "ad"
        ],
        "tricky": "ea"
      },
      {
        "id": "ji-g6s2-u5-rest",
        "unitId": "ji-g6s2-u5",
        "en": "rest",
        "zh": "休息；静止",
        "phonetic": "/rest/",
        "emoji": "📚",
        "syllables": [
          "re",
          "st"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g6s2-u5-sherwood-forest",
        "unitId": "ji-g6s2-u5",
        "en": "Sherwood Forest",
        "zh": "舍伍德森林；雪伍德森林",
        "phonetic": "",
        "emoji": "🌸",
        "syllables": [
          "Sh",
          "erw",
          "ood",
          "Fo",
          "rest"
        ],
        "tricky": "Sh"
      },
      {
        "id": "ji-g6s2-u5-shock",
        "unitId": "ji-g6s2-u5",
        "en": "shock",
        "zh": "休克；震惊",
        "phonetic": "/ʃɑːk/",
        "emoji": "📚",
        "syllables": [
          "sho",
          "ck"
        ],
        "tricky": "sh"
      },
      {
        "id": "ji-g6s2-u5-spiderman",
        "unitId": "ji-g6s2-u5",
        "en": "Spiderman",
        "zh": "高空作业的建筑工人",
        "phonetic": "/ˈspaɪdərmæn/",
        "emoji": "📚",
        "syllables": [
          "Spi",
          "derm",
          "an"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g6s2-u5-trick",
        "unitId": "ji-g6s2-u5",
        "en": "trick",
        "zh": "诡计；恶作剧",
        "phonetic": "/trɪk/",
        "emoji": "📚",
        "syllables": [
          "tri",
          "ck"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g6s2-u5-win",
        "unitId": "ji-g6s2-u5",
        "en": "win",
        "zh": "赢；胜利",
        "phonetic": "/wɪn/",
        "emoji": "📚",
        "syllables": [
          "w",
          "in"
        ],
        "tricky": "i"
      }
    ]
  },
  {
    "id": "ji-g6s2-u6",
    "edition": "joinin",
    "grade": "g6s2",
    "gradeLabel": "六年级下册",
    "unitLabel": "Unit 6",
    "title": "未来机器人",
    "icon": "🤖",
    "themeColor": "#00D2D3",
    "bossSkin": "boss_octo",
    "bossName": "深海章鱼机甲王",
    "sticker": {
      "id": "st-ji-g6s2-u6",
      "name": "科创小发明",
      "icon": "🤖",
      "desc": "攻克 Join In 六年级下册 Unit 6《未来机器人》解锁"
    },
    "words": [
      {
        "id": "ji-g6s2-u6-dangerous",
        "unitId": "ji-g6s2-u6",
        "en": "dangerous",
        "zh": "危险的；危险地",
        "phonetic": "/ˈdeɪndʒərəs/",
        "emoji": "🤖",
        "syllables": [
          "dang",
          "e",
          "rous"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s2-u6-enough",
        "unitId": "ji-g6s2-u6",
        "en": "enough",
        "zh": "足够的",
        "phonetic": "/ɪˈnʌf/",
        "emoji": "🤖",
        "syllables": [
          "eno",
          "ugh"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g6s2-u6-every-now-and-then",
        "unitId": "ji-g6s2-u6",
        "en": "every now and then",
        "zh": "时不时；偶尔",
        "phonetic": "",
        "emoji": "🤖",
        "syllables": [
          "eve",
          "ry",
          "now",
          "and",
          "th",
          "en"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g6s2-u6-glad",
        "unitId": "ji-g6s2-u6",
        "en": "glad",
        "zh": "高兴的",
        "phonetic": "/ɡlæd/",
        "emoji": "😄",
        "syllables": [
          "gl",
          "ad"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s2-u6-ocean",
        "unitId": "ji-g6s2-u6",
        "en": "ocean",
        "zh": "海洋",
        "phonetic": "/ˈoʊʃn/",
        "emoji": "🐟",
        "syllables": [
          "oce",
          "an"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g6s2-u6-owl",
        "unitId": "ji-g6s2-u6",
        "en": "owl",
        "zh": "猫头鹰",
        "phonetic": "/aʊl/",
        "emoji": "🐦",
        "syllables": [
          "o",
          "wl"
        ],
        "tricky": "ow"
      },
      {
        "id": "ji-g6s2-u6-robot",
        "unitId": "ji-g6s2-u6",
        "en": "robot",
        "zh": "机器人",
        "phonetic": "/ˈroʊbɑːt/",
        "emoji": "🤖",
        "syllables": [
          "ro",
          "bot"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g6s2-u6-situation",
        "unitId": "ji-g6s2-u6",
        "en": "situation",
        "zh": "情况；形势",
        "phonetic": "/ˌsɪtʃuˈeɪʃn/",
        "emoji": "🤖",
        "syllables": [
          "si",
          "tua",
          "tion"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g6s2-u6-sure",
        "unitId": "ji-g6s2-u6",
        "en": "sure",
        "zh": "确信的；可靠的",
        "phonetic": "/ʃʊr/",
        "emoji": "🤖",
        "syllables": [
          "su",
          "re"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g6s2-u6-wish",
        "unitId": "ji-g6s2-u6",
        "en": "wish",
        "zh": "希望；祝福",
        "phonetic": "/wɪʃ/",
        "emoji": "🤖",
        "syllables": [
          "wi",
          "sh"
        ],
        "tricky": "i"
      }
    ]
  },
  {
    "id": "ji-g6s2-u7",
    "edition": "joinin",
    "grade": "g6s2",
    "gradeLabel": "六年级下册",
    "unitLabel": "拓展篇",
    "title": "苏格兰古堡",
    "icon": "🐠",
    "themeColor": "#FF9FF3",
    "bossSkin": "boss_dino",
    "bossName": "积木暴龙霸王",
    "sticker": {
      "id": "st-ji-g6s2-u7",
      "name": "环球毕业星",
      "icon": "🐠",
      "desc": "攻克 Join In 六年级下册 拓展篇《苏格兰古堡》解锁"
    },
    "words": [
      {
        "id": "ji-g6s2-u7-become",
        "unitId": "ji-g6s2-u7",
        "en": "become",
        "zh": "适合；相称",
        "phonetic": "/bɪˈkʌm/",
        "emoji": "🐠",
        "syllables": [
          "be",
          "co",
          "me"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g6s2-u7-colourful",
        "unitId": "ji-g6s2-u7",
        "en": "colourful",
        "zh": "鲜艳的；生动的",
        "phonetic": "/ˈkʌlərfl/",
        "emoji": "🌈",
        "syllables": [
          "co",
          "lourf",
          "ul"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g6s2-u7-dunvegan-castle",
        "unitId": "ji-g6s2-u7",
        "en": "Dunvegan Castle",
        "zh": "邓韦根城堡(地名)",
        "phonetic": "",
        "emoji": "🏰",
        "syllables": [
          "Dunv",
          "e",
          "gan",
          "Cast",
          "le"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g6s2-u7-edinburgh",
        "unitId": "ji-g6s2-u7",
        "en": "Edinburgh",
        "zh": "爱丁堡",
        "phonetic": "/'edinbərə/",
        "emoji": "🐠",
        "syllables": [
          "Edi",
          "nbu",
          "rgh"
        ],
        "tricky": "E"
      },
      {
        "id": "ji-g6s2-u7-glasgow",
        "unitId": "ji-g6s2-u7",
        "en": "Glasgow",
        "zh": "格拉斯哥",
        "phonetic": "/'ɡlɑ:sɡəu/",
        "emoji": "🐠",
        "syllables": [
          "Gl",
          "as",
          "gow"
        ],
        "tricky": "a"
      },
      {
        "id": "ji-g6s2-u7-goldfish",
        "unitId": "ji-g6s2-u7",
        "en": "goldfish",
        "zh": "金鱼",
        "phonetic": "/ˈɡoʊldfɪʃ/",
        "emoji": "🐟",
        "syllables": [
          "go",
          "ldf",
          "ish"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g6s2-u7-gun",
        "unitId": "ji-g6s2-u7",
        "en": "gun",
        "zh": "玩具枪；枪",
        "phonetic": "/ɡʌn/",
        "emoji": "🐠",
        "syllables": [
          "g",
          "un"
        ],
        "tricky": "u"
      },
      {
        "id": "ji-g6s2-u7-hiding",
        "unitId": "ji-g6s2-u7",
        "en": "hiding",
        "zh": "躲藏",
        "phonetic": "/ˈhaɪdɪŋ/",
        "emoji": "🐠",
        "syllables": [
          "hi",
          "ding"
        ],
        "tricky": "i"
      },
      {
        "id": "ji-g6s2-u7-loch-ness",
        "unitId": "ji-g6s2-u7",
        "en": "Loch Ness",
        "zh": "尼斯湖",
        "phonetic": "",
        "emoji": "🐠",
        "syllables": [
          "Lo",
          "ch",
          "Ne",
          "ss"
        ],
        "tricky": "o"
      },
      {
        "id": "ji-g6s2-u7-nessie",
        "unitId": "ji-g6s2-u7",
        "en": "Nessie",
        "zh": "尼斯湖水怪",
        "phonetic": "/ˈnesi/",
        "emoji": "🐠",
        "syllables": [
          "Ness",
          "ie"
        ],
        "tricky": "e"
      },
      {
        "id": "ji-g6s2-u7-painting",
        "unitId": "ji-g6s2-u7",
        "en": "painting",
        "zh": "绘画；油画",
        "phonetic": "/ˈpeɪntɪŋ/",
        "emoji": "🐠",
        "syllables": [
          "pa",
          "int",
          "ing"
        ],
        "tricky": "ai"
      }
    ]
  }
];
  return { JOININ_UNITS };
})();

// === Module: data/wordbooks.js ===
const __wordbooks = (() => {
  const { PEP_UNITS } = __wordsPep;
  const { JOININ_UNITS } = __wordsJoinIn;
// 双教材词库总注册表：人教 PEP（襄阳/通用 8 册） + 剑桥 Join In（武汉专版 8 册）


const EDITIONS = [
  {
    id: 'pep',
    name: '人教 PEP',
    regionTag: '襄阳 / 湖北通用',
    desc: '三年级起点 · 3–6年级全8册 (851词)',
    shortLabel: '人教 PEP（襄阳/通用）',
  },
  {
    id: 'joinin',
    name: '剑桥 Join In',
    regionTag: '武汉专版',
    desc: '外研社剑桥版 · 3–6年级全8册 (1456词)',
    shortLabel: '剑桥 Join In（武汉）',
  },
];

const SEMESTERS = [
  {
    "id": "g3s1",
    "label": "三年级上册",
    "short": "三上"
  },
  {
    "id": "g3s2",
    "label": "三年级下册",
    "short": "三下"
  },
  {
    "id": "g4s1",
    "label": "四年级上册",
    "short": "四上"
  },
  {
    "id": "g4s2",
    "label": "四年级下册",
    "short": "四下"
  },
  {
    "id": "g5s1",
    "label": "五年级上册",
    "short": "五上"
  },
  {
    "id": "g5s2",
    "label": "五年级下册",
    "short": "五下"
  },
  {
    "id": "g6s1",
    "label": "六年级上册",
    "short": "六上"
  },
  {
    "id": "g6s2",
    "label": "六年级下册",
    "short": "六下"
  }
];

const SEMESTER_SHORT_LABELS = Object.fromEntries(
  SEMESTERS.map((s) => [s.id, s.short])
);

const CLIMB_TIERS = SEMESTERS.map((s, idx) => ({
  tier: idx,
  semester: s.id,
  label: s.label,
  short: s.short,
  title: `第 ${idx + 1} 阶 · ${s.label}`,
  modeHint:
    idx <= 1
      ? '听音选词为主 · 夯实核心基础'
      : idx <= 3
        ? '选词 + 自然拼读 · 强化易混分辨'
        : idx <= 5
          ? '精英盲听 + 拼读 + 拼写进阶'
          : '全题型混合突击 + 高阶易混大挑战',
}));

const CONFUSABLE_CLUSTERS = [
  [
    "red",
    "bed",
    "head",
    "bread",
    "read"
  ],
  [
    "pen",
    "ten",
    "hen",
    "men",
    "open"
  ],
  [
    "bag",
    "big",
    "pig",
    "dig",
    "leg"
  ],
  [
    "cat",
    "cap",
    "hat",
    "fat",
    "mat",
    "rat",
    "bat"
  ],
  [
    "book",
    "look",
    "cook",
    "foot",
    "good",
    "food"
  ],
  [
    "ear",
    "bear",
    "pear",
    "near",
    "hear",
    "wear",
    "year",
    "dear"
  ],
  [
    "eye",
    "bye",
    "my",
    "fly",
    "shy",
    "sky"
  ],
  [
    "nose",
    "rose",
    "close",
    "those",
    "whose"
  ],
  [
    "hand",
    "band",
    "land",
    "sand",
    "stand",
    "and"
  ],
  [
    "face",
    "race",
    "place",
    "space",
    "cake"
  ],
  [
    "rice",
    "nice",
    "ice",
    "mice",
    "dice"
  ],
  [
    "bike",
    "like",
    "hike",
    "kite",
    "white",
    "write"
  ],
  [
    "duck",
    "luck",
    "truck",
    "clock",
    "sock",
    "black",
    "back"
  ],
  [
    "tree",
    "three",
    "green",
    "sheep",
    "sleep",
    "sweet",
    "street"
  ],
  [
    "boat",
    "coat",
    "goat",
    "road"
  ],
  [
    "car",
    "card",
    "park",
    "dark",
    "star",
    "far",
    "arm",
    "farm"
  ],
  [
    "tall",
    "ball",
    "wall",
    "hall",
    "small",
    "fall",
    "call",
    "all"
  ],
  [
    "sun",
    "fun",
    "run",
    "gun",
    "mum",
    "one"
  ],
  [
    "hot",
    "not",
    "dog",
    "box",
    "fox",
    "lot"
  ],
  [
    "cold",
    "old",
    "gold",
    "hold",
    "told"
  ],
  [
    "cool",
    "pool",
    "school",
    "fool",
    "tool"
  ],
  [
    "fish",
    "dish",
    "wish",
    "wash"
  ],
  [
    "ship",
    "shop",
    "shoe",
    "short",
    "shirt",
    "skirt"
  ],
  [
    "chair",
    "hair",
    "fair",
    "pair",
    "stair"
  ],
  [
    "day",
    "may",
    "way",
    "say",
    "play",
    "stay",
    "today"
  ],
  [
    "night",
    "light",
    "right",
    "bright",
    "eight"
  ],
  [
    "rain",
    "train",
    "pain",
    "paint",
    "wait"
  ],
  [
    "snow",
    "slow",
    "show",
    "know",
    "window",
    "yellow",
    "shadow"
  ],
  [
    "cow",
    "how",
    "now",
    "brown",
    "down",
    "town"
  ],
  [
    "house",
    "mouse",
    "mouth",
    "month",
    "south"
  ],
  [
    "thirteen",
    "fourteen",
    "fifteen",
    "sixteen",
    "seventeen",
    "eighteen",
    "nineteen"
  ],
  [
    "thirty",
    "forty",
    "fifty",
    "sixty",
    "seventy",
    "eighty",
    "ninety",
    "twenty"
  ],
  [
    "tuesday",
    "thursday",
    "sunday",
    "monday",
    "friday",
    "saturday",
    "wednesday"
  ],
  [
    "january",
    "february",
    "june",
    "july",
    "april",
    "august"
  ],
  [
    "younger",
    "older",
    "taller",
    "shorter",
    "longer",
    "thinner",
    "heavier",
    "bigger",
    "smaller",
    "stronger",
    "smarter",
    "lower",
    "faster",
    "better"
  ],
  [
    "uncle",
    "aunt",
    "auntie",
    "cousin",
    "grandma",
    "grandad"
  ],
  [
    "kitchen",
    "chicken",
    "children"
  ],
  [
    "work",
    "walk",
    "word",
    "world",
    "warm"
  ],
  [
    "quiet",
    "quite",
    "quick"
  ],
  [
    "letter",
    "better",
    "later",
    "water"
  ],
  [
    "weather",
    "sweater",
    "father",
    "mother",
    "brother",
    "together"
  ],
  [
    "plane",
    "plant",
    "plan",
    "plate",
    "play"
  ],
  [
    "glass",
    "class",
    "grass",
    "pass"
  ],
  [
    "clean",
    "clear",
    "clever"
  ],
  [
    "wear",
    "where",
    "there",
    "here"
  ],
  [
    "live",
    "like",
    "love",
    "life",
    "left"
  ],
  [
    "study",
    "sunny",
    "funny",
    "bunny",
    "cloudy",
    "windy",
    "rainy",
    "snowy"
  ],
  [
    "diary",
    "dictionary",
    "dirty"
  ],
  [
    "cinema",
    "camera"
  ],
  [
    "habit",
    "rabbit"
  ],
  [
    "hero",
    "heroine"
  ],
  [
    "desert",
    "dessert"
  ],
  [
    "dairy",
    "diary"
  ]
];


const UNITS = PEP_UNITS;
const ALL_UNITS = [...PEP_UNITS, ...JOININ_UNITS];
const ALL_WORDS = ALL_UNITS.flatMap((unit) => unit.words);

const UNIT_MAP = new Map(ALL_UNITS.map((unit) => [unit.id, unit]));
const WORD_MAP = new Map(ALL_WORDS.map((word) => [word.id, word]));

function getEditionMeta(edition) {
  return EDITIONS.find((e) => e.id === edition) || EDITIONS[0];
}

function getEditionUnits(edition = 'pep') {
  return edition === 'joinin' ? JOININ_UNITS : PEP_UNITS;
}

function getEditionWords(edition = 'pep') {
  return getEditionUnits(edition).flatMap((u) => u.words);
}

function getUnitById(unitId) {
  return UNIT_MAP.get(unitId) || null;
}

function getWordById(wordId) {
  return WORD_MAP.get(wordId) || null;
}

const PRAISE_LINES = [
  '太棒啦，一发入魂！',
  '这都能秒答，你明明早就记住啦！',
  '彩墨泡泡炸开啦，小射手真厉害！',
  '耳朵真灵，一听就打中了！',
  '完美连击！小鱼老师给你点大大的赞！',
  '哇塞，这拼读功力又涨了一大截！',
  '准得像小神枪手，继续冲呀！',
  '墨水小怪都看呆啦，太强了吧！',
  '今天的状态像小太阳一样发光！',
  '这么难的词也被你轻松拿下啦！',
  '节奏感超好，单词小宇宙爆发啦！',
  '叮咚！又收服一个单词小精灵！',
];

const ENCOURAGE_LINES = [
  '差一点点就打中啦，再听一遍小喇叭！',
  '没关系呀，刚才那发水花在帮你记住它呢！',
  '别着急，看看亮起来的小字母提示吧！',
  '小鱼老师陪着你，再来一发试试看！',
  '记住这个小机关，下一发一定能稳稳命中！',
  '很棒的尝试！多听一次发音就更熟啦！',
  '错一次没关系，它马上就会变成你的老朋友！',
  '深呼吸，瞄准亮晶晶的音节泡泡再打一次！',
];

const BOSS_LINES = {
  intro: [
    '嘿嘿，我是懒洋洋墨水怪！敢来用彩墨水枪叫醒我吗？',
    '想拿走单元贴纸？先接住我的英语单词大考验吧！',
    '哇哈哈，我把这些单词藏进彩墨泡泡里啦，快来找找看！',
  ],
  deflate: [
    '哎哟！被你的彩墨水花打中了，好痒好舒服……',
    '哇啊！你竟然连这题都会，我的墨水盾牌漏气啦！',
    '停一停！你怎么越打越准呀，我要变小啦！',
  ],
  sneeze: [
    '阿嚏——！彩墨水花飞进鼻子里啦，但这次我先躲过去啦！',
    '呼呼，差点被水枪冲走！再给你一次出招的机会！',
    '阿嚏！这个小词可有点狡猾哦，看准字母再来一发！',
  ],
  victory: [
    '噗通！我彻底被你治好睡意啦，单元贴纸送给你！',
    '服气服气！你是真正的单词神射手，我们交个朋友吧！',
    '哇，浑身洗得亮晶晶的！这枚闪亮贴纸归你啦！',
  ],
};
  return { PEP_UNITS, JOININ_UNITS, EDITIONS, SEMESTERS, SEMESTER_SHORT_LABELS, CLIMB_TIERS, CONFUSABLE_CLUSTERS, UNITS, ALL_UNITS, ALL_WORDS, UNIT_MAP, WORD_MAP, PRAISE_LINES, ENCOURAGE_LINES, BOSS_LINES, getEditionMeta, getEditionUnits, getEditionWords, getUnitById, getWordById };
})();

// === Module: data/word_audio_map.js ===
const __wordAudioMap = (() => {
// 自动生成的全词库离线单词发音映射表（路径相对于 assets/audio/）
const WORD_AUDIO_MAP = {
  "a": "words/w_a.mp3",
  "a few": "words/w_a_few.mp3",
  "a lot": "words/w_a_lot.mp3",
  "a.m.": "words/w_a_m.mp3",
  "about": "words/w_about.mp3",
  "above": "words/w_above.mp3",
  "abracadabra": "words/w_abracadabra.mp3",
  "accident": "words/w_accident.mp3",
  "across": "words/w_across.mp3",
  "act": "words/w_act.mp3",
  "action": "words/w_action.mp3",
  "active": "words/w_active.mp3",
  "activity": "words/w_activity.mp3",
  "adventure": "words/w_adventure.mp3",
  "afraid": "words/w_afraid.mp3",
  "africa": "words/w_africa.mp3",
  "after": "words/w_after.mp3",
  "afternoon": "words/w_afternoon.mp3",
  "again": "words/w_again.mp3",
  "age": "words/w_age.mp3",
  "ago": "words/w_ago.mp3",
  "ah": "words/w_ah.mp3",
  "ahead": "words/w_ahead.mp3",
  "air": "words/w_air.mp3",
  "alarm clock": "words/w_alarm_clock.mp3",
  "alaska": "words/w_alaska.mp3",
  "all": "words/w_all.mp3",
  "all right": "words/w_all_right.mp3",
  "almost": "words/w_almost.mp3",
  "alone": "words/w_alone.mp3",
  "along": "words/w_along.mp3",
  "alphabet": "words/w_alphabet.mp3",
  "alright": "words/w_alright.mp3",
  "also": "words/w_also.mp3",
  "always": "words/w_always.mp3",
  "amazing": "words/w_amazing.mp3",
  "american": "words/w_american.mp3",
  "american football": "words/w_american_football.mp3",
  "an": "words/w_an.mp3",
  "and": "words/w_and.mp3",
  "angry": "words/w_angry.mp3",
  "animal": "words/w_animal.mp3",
  "another": "words/w_another.mp3",
  "answer": "words/w_answer.mp3",
  "ant": "words/w_ant.mp3",
  "any": "words/w_any.mp3",
  "anyone": "words/w_anyone.mp3",
  "anything": "words/w_anything.mp3",
  "appear": "words/w_appear.mp3",
  "apple": "words/w_apple.mp3",
  "april": "words/w_april.mp3",
  "arctic": "words/w_arctic.mp3",
  "are": "words/w_are.mp3",
  "are not": "words/w_are_not.mp3",
  "aren't": "words/w_aren_t.mp3",
  "argentina": "words/w_argentina.mp3",
  "arm": "words/w_arm.mp3",
  "around": "words/w_around.mp3",
  "art": "words/w_art.mp3",
  "art room": "words/w_art_room.mp3",
  "as": "words/w_as.mp3",
  "ask": "words/w_ask.mp3",
  "asleep": "words/w_asleep.mp3",
  "at": "words/w_at.mp3",
  "at the moment": "words/w_at_the_moment.mp3",
  "ate": "words/w_ate.mp3",
  "athlete": "words/w_athlete.mp3",
  "atishoo": "words/w_atishoo.mp3",
  "attention": "words/w_attention.mp3",
  "august": "words/w_august.mp3",
  "aunt": "words/w_aunt.mp3",
  "auntie": "words/w_auntie.mp3",
  "australia": "words/w_australia.mp3",
  "australia day": "words/w_australia_day.mp3",
  "australian": "words/w_australian.mp3",
  "autograph": "words/w_autograph.mp3",
  "autumn": "words/w_autumn.mp3",
  "away": "words/w_away.mp3",
  "baby": "words/w_baby.mp3",
  "baby brother": "words/w_baby_brother.mp3",
  "back": "words/w_back.mp3",
  "bad": "words/w_bad.mp3",
  "badly": "words/w_badly.mp3",
  "badminton": "words/w_badminton.mp3",
  "bag": "words/w_bag.mp3",
  "bake": "words/w_bake.mp3",
  "ball": "words/w_ball.mp3",
  "bamboo": "words/w_bamboo.mp3",
  "banana": "words/w_banana.mp3",
  "band": "words/w_band.mp3",
  "bandage": "words/w_bandage.mp3",
  "bank": "words/w_bank.mp3",
  "basket": "words/w_basket.mp3",
  "basketball": "words/w_basketball.mp3",
  "bath": "words/w_bath.mp3",
  "bathroom": "words/w_bathroom.mp3",
  "be": "words/w_be.mp3",
  "be afraid of": "words/w_be_afraid_of.mp3",
  "be careful": "words/w_be_careful.mp3",
  "be quiet.": "words/w_be_quiet.mp3",
  "beach": "words/w_beach.mp3",
  "bear": "words/w_bear.mp3",
  "beautiful": "words/w_beautiful.mp3",
  "because": "words/w_because.mp3",
  "become": "words/w_become.mp3",
  "bed": "words/w_bed.mp3",
  "bedroom": "words/w_bedroom.mp3",
  "bee": "words/w_bee.mp3",
  "beef": "words/w_beef.mp3",
  "before": "words/w_before.mp3",
  "begin": "words/w_begin.mp3",
  "behind": "words/w_behind.mp3",
  "bell": "words/w_bell.mp3",
  "belt": "words/w_belt.mp3",
  "bend": "words/w_bend.mp3",
  "beside": "words/w_beside.mp3",
  "best": "words/w_best.mp3",
  "better": "words/w_better.mp3",
  "between": "words/w_between.mp3",
  "big": "words/w_big.mp3",
  "bigger": "words/w_bigger.mp3",
  "bike": "words/w_bike.mp3",
  "bird": "words/w_bird.mp3",
  "birthday": "words/w_birthday.mp3",
  "black": "words/w_black.mp3",
  "black rhino": "words/w_black_rhino.mp3",
  "blackboard": "words/w_blackboard.mp3",
  "blazer": "words/w_blazer.mp3",
  "bless you!": "words/w_bless_you.mp3",
  "blind": "words/w_blind.mp3",
  "blink": "words/w_blink.mp3",
  "blood": "words/w_blood.mp3",
  "blouse": "words/w_blouse.mp3",
  "blow a kiss": "words/w_blow_a_kiss.mp3",
  "blue": "words/w_blue.mp3",
  "blush": "words/w_blush.mp3",
  "board": "words/w_board.mp3",
  "boat": "words/w_boat.mp3",
  "boating": "words/w_boating.mp3",
  "body": "words/w_body.mp3",
  "book": "words/w_book.mp3",
  "bookshop": "words/w_bookshop.mp3",
  "bookstore": "words/w_bookstore.mp3",
  "bookworm": "words/w_bookworm.mp3",
  "boot": "words/w_boot.mp3",
  "boring": "words/w_boring.mp3",
  "born to": "words/w_born_to.mp3",
  "boss": "words/w_boss.mp3",
  "both": "words/w_both.mp3",
  "bottle": "words/w_bottle.mp3",
  "bought": "words/w_bought.mp3",
  "bow and arrow": "words/w_bow_and_arrow.mp3",
  "bowl": "words/w_bowl.mp3",
  "box": "words/w_box.mp3",
  "boy": "words/w_boy.mp3",
  "brave": "words/w_brave.mp3",
  "brazil": "words/w_brazil.mp3",
  "bread": "words/w_bread.mp3",
  "break": "words/w_break.mp3",
  "breakfast": "words/w_breakfast.mp3",
  "breath": "words/w_breath.mp3",
  "bridge": "words/w_bridge.mp3",
  "bright": "words/w_bright.mp3",
  "bring": "words/w_bring.mp3",
  "british": "words/w_british.mp3",
  "broken": "words/w_broken.mp3",
  "brother": "words/w_brother.mp3",
  "brown": "words/w_brown.mp3",
  "bucket": "words/w_bucket.mp3",
  "budgie": "words/w_budgie.mp3",
  "build": "words/w_build.mp3",
  "building": "words/w_building.mp3",
  "bunny": "words/w_bunny.mp3",
  "bus": "words/w_bus.mp3",
  "bus stop": "words/w_bus_stop.mp3",
  "bush": "words/w_bush.mp3",
  "businessman": "words/w_businessman.mp3",
  "busy": "words/w_busy.mp3",
  "but": "words/w_but.mp3",
  "butter": "words/w_butter.mp3",
  "butterfly": "words/w_butterfly.mp3",
  "buy": "words/w_buy.mp3",
  "by": "words/w_by.mp3",
  "bye-bye": "words/w_bye_bye.mp3",
  "cactus": "words/w_cactus.mp3",
  "cake": "words/w_cake.mp3",
  "california": "words/w_california.mp3",
  "call": "words/w_call.mp3",
  "call out": "words/w_call_out.mp3",
  "camera": "words/w_camera.mp3",
  "camp": "words/w_camp.mp3",
  "campsite": "words/w_campsite.mp3",
  "can": "words/w_can.mp3",
  "can not": "words/w_can_not.mp3",
  "can't": "words/w_can_t.mp3",
  "canada": "words/w_canada.mp3",
  "canadian": "words/w_canadian.mp3",
  "canberra": "words/w_canberra.mp3",
  "candy": "words/w_candy.mp3",
  "canteen": "words/w_canteen.mp3",
  "cap": "words/w_cap.mp3",
  "capital": "words/w_capital.mp3",
  "captain": "words/w_captain.mp3",
  "car": "words/w_car.mp3",
  "card": "words/w_card.mp3",
  "cardboard": "words/w_cardboard.mp3",
  "cardigan": "words/w_cardigan.mp3",
  "carrot": "words/w_carrot.mp3",
  "carry": "words/w_carry.mp3",
  "cartoon": "words/w_cartoon.mp3",
  "cassette": "words/w_cassette.mp3",
  "castle": "words/w_castle.mp3",
  "cat": "words/w_cat.mp3",
  "catch": "words/w_catch.mp3",
  "cave": "words/w_cave.mp3",
  "cd": "words/w_cd.mp3",
  "cd player": "words/w_cd_player.mp3",
  "cd-rom": "words/w_cd_rom.mp3",
  "celebrate": "words/w_celebrate.mp3",
  "celery": "words/w_celery.mp3",
  "centimetre": "words/w_centimetre.mp3",
  "chain": "words/w_chain.mp3",
  "chair": "words/w_chair.mp3",
  "chance": "words/w_chance.mp3",
  "change": "words/w_change.mp3",
  "chant": "words/w_chant.mp3",
  "chase": "words/w_chase.mp3",
  "cheap": "words/w_cheap.mp3",
  "check": "words/w_check.mp3",
  "check out": "words/w_check_out.mp3",
  "cheese": "words/w_cheese.mp3",
  "cheetah": "words/w_cheetah.mp3",
  "cherry": "words/w_cherry.mp3",
  "chewing gum": "words/w_chewing_gum.mp3",
  "chicken": "words/w_chicken.mp3",
  "child": "words/w_child.mp3",
  "childish": "words/w_childish.mp3",
  "children": "words/w_children.mp3",
  "children's day": "words/w_children_s_day.mp3",
  "chimney": "words/w_chimney.mp3",
  "china": "words/w_china.mp3",
  "chinese": "words/w_chinese.mp3",
  "chinese book": "words/w_chinese_book.mp3",
  "chinese leaves": "words/w_chinese_leaves.mp3",
  "chips": "words/w_chips.mp3",
  "chocolate": "words/w_chocolate.mp3",
  "chopsticks": "words/w_chopsticks.mp3",
  "chorus": "words/w_chorus.mp3",
  "christmas": "words/w_christmas.mp3",
  "church": "words/w_church.mp3",
  "cinema": "words/w_cinema.mp3",
  "circle": "words/w_circle.mp3",
  "city": "words/w_city.mp3",
  "clap": "words/w_clap.mp3",
  "class": "words/w_class.mp3",
  "classmate": "words/w_classmate.mp3",
  "classroom": "words/w_classroom.mp3",
  "clean": "words/w_clean.mp3",
  "clean my room": "words/w_clean_my_room.mp3",
  "cleaned": "words/w_cleaned.mp3",
  "clear": "words/w_clear.mp3",
  "clever": "words/w_clever.mp3",
  "climb": "words/w_climb.mp3",
  "climbing": "words/w_climbing.mp3",
  "clock": "words/w_clock.mp3",
  "close": "words/w_close.mp3",
  "clothes": "words/w_clothes.mp3",
  "cloudy": "words/w_cloudy.mp3",
  "clown": "words/w_clown.mp3",
  "club": "words/w_club.mp3",
  "cm": "words/w_cm.mp3",
  "coach": "words/w_coach.mp3",
  "coat": "words/w_coat.mp3",
  "coin": "words/w_coin.mp3",
  "cola": "words/w_cola.mp3",
  "cold": "words/w_cold.mp3",
  "collect": "words/w_collect.mp3",
  "college": "words/w_college.mp3",
  "colour": "words/w_colour.mp3",
  "colourful": "words/w_colourful.mp3",
  "come": "words/w_come.mp3",
  "come along": "words/w_come_along.mp3",
  "come in": "words/w_come_in.mp3",
  "come on": "words/w_come_on.mp3",
  "come to a stop": "words/w_come_to_a_stop.mp3",
  "comic": "words/w_comic.mp3",
  "comic book": "words/w_comic_book.mp3",
  "competition": "words/w_competition.mp3",
  "computer": "words/w_computer.mp3",
  "computer room": "words/w_computer_room.mp3",
  "confident": "words/w_confident.mp3",
  "congratulations": "words/w_congratulations.mp3",
  "contest": "words/w_contest.mp3",
  "cook": "words/w_cook.mp3",
  "cooking": "words/w_cooking.mp3",
  "cool": "words/w_cool.mp3",
  "corn": "words/w_corn.mp3",
  "corn-on-the-cob": "words/w_corn_on_the_cob.mp3",
  "cornflakes": "words/w_cornflakes.mp3",
  "correct": "words/w_correct.mp3",
  "could": "words/w_could.mp3",
  "count": "words/w_count.mp3",
  "count to ten": "words/w_count_to_ten.mp3",
  "country": "words/w_country.mp3",
  "countryside": "words/w_countryside.mp3",
  "cousin": "words/w_cousin.mp3",
  "cow": "words/w_cow.mp3",
  "cowboy": "words/w_cowboy.mp3",
  "cowboy hat": "words/w_cowboy_hat.mp3",
  "crayon": "words/w_crayon.mp3",
  "crazy": "words/w_crazy.mp3",
  "croak": "words/w_croak.mp3",
  "crocodile": "words/w_crocodile.mp3",
  "crossing": "words/w_crossing.mp3",
  "cry": "words/w_cry.mp3",
  "cry out": "words/w_cry_out.mp3",
  "cucumber": "words/w_cucumber.mp3",
  "culture": "words/w_culture.mp3",
  "cup": "words/w_cup.mp3",
  "curtain": "words/w_curtain.mp3",
  "cut": "words/w_cut.mp3",
  "cut out": "words/w_cut_out.mp3",
  "cute": "words/w_cute.mp3",
  "cycle helmet": "words/w_cycle_helmet.mp3",
  "cycling": "words/w_cycling.mp3",
  "cyclist": "words/w_cyclist.mp3",
  "dad": "words/w_dad.mp3",
  "dance": "words/w_dance.mp3",
  "dancing": "words/w_dancing.mp3",
  "danger": "words/w_danger.mp3",
  "dangerous": "words/w_dangerous.mp3",
  "dare": "words/w_dare.mp3",
  "dark": "words/w_dark.mp3",
  "darling": "words/w_darling.mp3",
  "daughter": "words/w_daughter.mp3",
  "day": "words/w_day.mp3",
  "dead": "words/w_dead.mp3",
  "dear": "words/w_dear.mp3",
  "december": "words/w_december.mp3",
  "deep": "words/w_deep.mp3",
  "deer": "words/w_deer.mp3",
  "degree": "words/w_degree.mp3",
  "delicious": "words/w_delicious.mp3",
  "desk": "words/w_desk.mp3",
  "detective": "words/w_detective.mp3",
  "dialogue": "words/w_dialogue.mp3",
  "diary": "words/w_diary.mp3",
  "dice": "words/w_dice.mp3",
  "dictionary": "words/w_dictionary.mp3",
  "die": "words/w_die.mp3",
  "different": "words/w_different.mp3",
  "difficult": "words/w_difficult.mp3",
  "dig": "words/w_dig.mp3",
  "dining hall": "words/w_dining_hall.mp3",
  "dinner": "words/w_dinner.mp3",
  "dinosaur": "words/w_dinosaur.mp3",
  "direction": "words/w_direction.mp3",
  "dirty": "words/w_dirty.mp3",
  "dish": "words/w_dish.mp3",
  "do": "words/w_do.mp3",
  "do homework": "words/w_do_homework.mp3",
  "do kung fu": "words/w_do_kung_fu.mp3",
  "do morning exercises": "words/w_do_morning_exercises.mp3",
  "do not": "words/w_do_not.mp3",
  "do shopping": "words/w_do_shopping.mp3",
  "doctor": "words/w_doctor.mp3",
  "dog": "words/w_dog.mp3",
  "doggie": "words/w_doggie.mp3",
  "doing morning exercises": "words/w_doing_morning_exercises.mp3",
  "dollar": "words/w_dollar.mp3",
  "don't": "words/w_don_t.mp3",
  "door": "words/w_door.mp3",
  "doorbell": "words/w_doorbell.mp3",
  "dotted line": "words/w_dotted_line.mp3",
  "down": "words/w_down.mp3",
  "drama": "words/w_drama.mp3",
  "drank": "words/w_drank.mp3",
  "draw": "words/w_draw.mp3",
  "draw cartoons": "words/w_draw_cartoons.mp3",
  "dream": "words/w_dream.mp3",
  "dress": "words/w_dress.mp3",
  "dress up": "words/w_dress_up.mp3",
  "drink": "words/w_drink.mp3",
  "drinking": "words/w_drinking.mp3",
  "drive": "words/w_drive.mp3",
  "driver": "words/w_driver.mp3",
  "drop": "words/w_drop.mp3",
  "duck": "words/w_duck.mp3",
  "dunvegan castle": "words/w_dunvegan_castle.mp3",
  "dust": "words/w_dust.mp3",
  "dvd": "words/w_dvd.mp3",
  "each": "words/w_each.mp3",
  "each other": "words/w_each_other.mp3",
  "ear": "words/w_ear.mp3",
  "early": "words/w_early.mp3",
  "earth": "words/w_earth.mp3",
  "east": "words/w_east.mp3",
  "easter": "words/w_easter.mp3",
  "easter bunny": "words/w_easter_bunny.mp3",
  "easy": "words/w_easy.mp3",
  "eat": "words/w_eat.mp3",
  "eat breakfast": "words/w_eat_breakfast.mp3",
  "eat dinner": "words/w_eat_dinner.mp3",
  "eating": "words/w_eating.mp3",
  "eating lunch": "words/w_eating_lunch.mp3",
  "edinburgh": "words/w_edinburgh.mp3",
  "egg": "words/w_egg.mp3",
  "eight": "words/w_eight.mp3",
  "eighteen": "words/w_eighteen.mp3",
  "eighty": "words/w_eighty.mp3",
  "elephant": "words/w_elephant.mp3",
  "eleven": "words/w_eleven.mp3",
  "else": "words/w_else.mp3",
  "email": "words/w_email.mp3",
  "end": "words/w_end.mp3",
  "english": "words/w_english.mp3",
  "english book": "words/w_english_book.mp3",
  "english class": "words/w_english_class.mp3",
  "enjoy": "words/w_enjoy.mp3",
  "enough": "words/w_enough.mp3",
  "enter": "words/w_enter.mp3",
  "er": "words/w_er.mp3",
  "eraser": "words/w_eraser.mp3",
  "evening": "words/w_evening.mp3",
  "every": "words/w_every.mp3",
  "every now and then": "words/w_every_now_and_then.mp3",
  "everybody": "words/w_everybody.mp3",
  "everyone": "words/w_everyone.mp3",
  "everything": "words/w_everything.mp3",
  "everywhere": "words/w_everywhere.mp3",
  "excited": "words/w_excited.mp3",
  "excuse me": "words/w_excuse_me.mp3",
  "exercise": "words/w_exercise.mp3",
  "exhibition": "words/w_exhibition.mp3",
  "expensive": "words/w_expensive.mp3",
  "eye": "words/w_eye.mp3",
  "face": "words/w_face.mp3",
  "fact": "words/w_fact.mp3",
  "factory": "words/w_factory.mp3",
  "fall": "words/w_fall.mp3",
  "fall asleep": "words/w_fall_asleep.mp3",
  "family": "words/w_family.mp3",
  "family name": "words/w_family_name.mp3",
  "famous": "words/w_famous.mp3",
  "fan": "words/w_fan.mp3",
  "fantastic": "words/w_fantastic.mp3",
  "far": "words/w_far.mp3",
  "farm": "words/w_farm.mp3",
  "farmer": "words/w_farmer.mp3",
  "fast": "words/w_fast.mp3",
  "fast asleep": "words/w_fast_asleep.mp3",
  "faster": "words/w_faster.mp3",
  "fat": "words/w_fat.mp3",
  "father": "words/w_father.mp3",
  "father christmas": "words/w_father_christmas.mp3",
  "favourite": "words/w_favourite.mp3",
  "feature": "words/w_feature.mp3",
  "february": "words/w_february.mp3",
  "feed": "words/w_feed.mp3",
  "feel": "words/w_feel.mp3",
  "feeling": "words/w_feeling.mp3",
  "fell": "words/w_fell.mp3",
  "felt": "words/w_felt.mp3",
  "ferry": "words/w_ferry.mp3",
  "festival": "words/w_festival.mp3",
  "fete": "words/w_fete.mp3",
  "few": "words/w_few.mp3",
  "fifteen": "words/w_fifteen.mp3",
  "fifth": "words/w_fifth.mp3",
  "fifty": "words/w_fifty.mp3",
  "fight": "words/w_fight.mp3",
  "film": "words/w_film.mp3",
  "finally": "words/w_finally.mp3",
  "find": "words/w_find.mp3",
  "fine": "words/w_fine.mp3",
  "finger": "words/w_finger.mp3",
  "finish": "words/w_finish.mp3",
  "first": "words/w_first.mp3",
  "first floor": "words/w_first_floor.mp3",
  "fish": "words/w_fish.mp3",
  "fisherman": "words/w_fisherman.mp3",
  "fishing": "words/w_fishing.mp3",
  "fit": "words/w_fit.mp3",
  "five": "words/w_five.mp3",
  "fix": "words/w_fix.mp3",
  "fixed": "words/w_fixed.mp3",
  "flag": "words/w_flag.mp3",
  "flavour": "words/w_flavour.mp3",
  "flipper": "words/w_flipper.mp3",
  "floor": "words/w_floor.mp3",
  "flower": "words/w_flower.mp3",
  "fly": "words/w_fly.mp3",
  "fold": "words/w_fold.mp3",
  "follow": "words/w_follow.mp3",
  "food": "words/w_food.mp3",
  "fool": "words/w_fool.mp3",
  "foot": "words/w_foot.mp3",
  "football": "words/w_football.mp3",
  "football player": "words/w_football_player.mp3",
  "footballer": "words/w_footballer.mp3",
  "for": "words/w_for.mp3",
  "for now": "words/w_for_now.mp3",
  "forest": "words/w_forest.mp3",
  "forever": "words/w_forever.mp3",
  "forget": "words/w_forget.mp3",
  "fork": "words/w_fork.mp3",
  "forty": "words/w_forty.mp3",
  "four": "words/w_four.mp3",
  "fourteen": "words/w_fourteen.mp3",
  "fourth": "words/w_fourth.mp3",
  "fox": "words/w_fox.mp3",
  "free": "words/w_free.mp3",
  "french": "words/w_french.mp3",
  "fresh": "words/w_fresh.mp3",
  "friday": "words/w_friday.mp3",
  "fridge": "words/w_fridge.mp3",
  "friend": "words/w_friend.mp3",
  "friendly": "words/w_friendly.mp3",
  "friendship": "words/w_friendship.mp3",
  "frog": "words/w_frog.mp3",
  "from": "words/w_from.mp3",
  "front": "words/w_front.mp3",
  "fruit": "words/w_fruit.mp3",
  "full": "words/w_full.mp3",
  "fun": "words/w_fun.mp3",
  "funny": "words/w_funny.mp3",
  "fur": "words/w_fur.mp3",
  "game": "words/w_game.mp3",
  "garden": "words/w_garden.mp3",
  "gave": "words/w_gave.mp3",
  "genius": "words/w_genius.mp3",
  "gentleman": "words/w_gentleman.mp3",
  "geography": "words/w_geography.mp3",
  "germany": "words/w_germany.mp3",
  "get": "words/w_get.mp3",
  "get along": "words/w_get_along.mp3",
  "get together": "words/w_get_together.mp3",
  "get up": "words/w_get_up.mp3",
  "ghost": "words/w_ghost.mp3",
  "gift": "words/w_gift.mp3",
  "giraffe": "words/w_giraffe.mp3",
  "girl": "words/w_girl.mp3",
  "give": "words/w_give.mp3",
  "glad": "words/w_glad.mp3",
  "glasgow": "words/w_glasgow.mp3",
  "glass": "words/w_glass.mp3",
  "glasses": "words/w_glasses.mp3",
  "glove": "words/w_glove.mp3",
  "glue": "words/w_glue.mp3",
  "go": "words/w_go.mp3",
  "go away": "words/w_go_away.mp3",
  "go boating": "words/w_go_boating.mp3",
  "go cycling": "words/w_go_cycling.mp3",
  "go fishing": "words/w_go_fishing.mp3",
  "go for a walk": "words/w_go_for_a_walk.mp3",
  "go home": "words/w_go_home.mp3",
  "go off": "words/w_go_off.mp3",
  "go on a picnic": "words/w_go_on_a_picnic.mp3",
  "go shopping": "words/w_go_shopping.mp3",
  "go swimming": "words/w_go_swimming.mp3",
  "go to bed": "words/w_go_to_bed.mp3",
  "go to school": "words/w_go_to_school.mp3",
  "goal": "words/w_goal.mp3",
  "goat": "words/w_goat.mp3",
  "gold": "words/w_gold.mp3",
  "golden": "words/w_golden.mp3",
  "goldfish": "words/w_goldfish.mp3",
  "gone": "words/w_gone.mp3",
  "good": "words/w_good.mp3",
  "good at": "words/w_good_at.mp3",
  "good idea": "words/w_good_idea.mp3",
  "good job": "words/w_good_job.mp3",
  "good night.": "words/w_good_night.mp3",
  "goodbye": "words/w_goodbye.mp3",
  "gps": "words/w_gps.mp3",
  "grade": "words/w_grade.mp3",
  "grandad": "words/w_grandad.mp3",
  "grandfather": "words/w_grandfather.mp3",
  "grandma": "words/w_grandma.mp3",
  "grandmother": "words/w_grandmother.mp3",
  "grandpa": "words/w_grandpa.mp3",
  "grandparent": "words/w_grandparent.mp3",
  "granny": "words/w_granny.mp3",
  "grape": "words/w_grape.mp3",
  "grass": "words/w_grass.mp3",
  "great": "words/w_great.mp3",
  "great britain": "words/w_great_britain.mp3",
  "green": "words/w_green.mp3",
  "green beans": "words/w_green_beans.mp3",
  "grey": "words/w_grey.mp3",
  "ground": "words/w_ground.mp3",
  "group": "words/w_group.mp3",
  "grown-up": "words/w_grown_up.mp3",
  "guess": "words/w_guess.mp3",
  "guide": "words/w_guide.mp3",
  "guitar": "words/w_guitar.mp3",
  "gun": "words/w_gun.mp3",
  "gym": "words/w_gym.mp3",
  "habit": "words/w_habit.mp3",
  "had": "words/w_had.mp3",
  "had a cold": "words/w_had_a_cold.mp3",
  "hair": "words/w_hair.mp3",
  "half": "words/w_half.mp3",
  "hall": "words/w_hall.mp3",
  "halloween": "words/w_halloween.mp3",
  "ham": "words/w_ham.mp3",
  "hamburger": "words/w_hamburger.mp3",
  "hamster": "words/w_hamster.mp3",
  "hand": "words/w_hand.mp3",
  "hands up!": "words/w_hands_up.mp3",
  "hang": "words/w_hang.mp3",
  "happen": "words/w_happen.mp3",
  "happy": "words/w_happy.mp3",
  "happy birthday!": "words/w_happy_birthday.mp3",
  "happy new year!": "words/w_happy_new_year.mp3",
  "hard": "words/w_hard.mp3",
  "hard-working": "words/w_hard_working.mp3",
  "hare": "words/w_hare.mp3",
  "has got": "words/w_has_got.mp3",
  "hat": "words/w_hat.mp3",
  "hate": "words/w_hate.mp3",
  "have": "words/w_have.mp3",
  "have ... class": "words/w_have_class.mp3",
  "have a look": "words/w_have_a_look.mp3",
  "have got": "words/w_have_got.mp3",
  "having ... class": "words/w_having_class.mp3",
  "hawaii": "words/w_hawaii.mp3",
  "he": "words/w_he.mp3",
  "head": "words/w_head.mp3",
  "head teacher": "words/w_head_teacher.mp3",
  "health": "words/w_health.mp3",
  "healthy": "words/w_healthy.mp3",
  "hear": "words/w_hear.mp3",
  "heart": "words/w_heart.mp3",
  "heavier": "words/w_heavier.mp3",
  "heavy": "words/w_heavy.mp3",
  "heeheehee": "words/w_heeheehee.mp3",
  "helicopter": "words/w_helicopter.mp3",
  "hello": "words/w_hello.mp3",
  "helmet": "words/w_helmet.mp3",
  "help": "words/w_help.mp3",
  "help yourself": "words/w_help_yourself.mp3",
  "help!": "words/w_help_eac2.mp3",
  "helpful": "words/w_helpful.mp3",
  "hen": "words/w_hen.mp3",
  "her": "words/w_her.mp3",
  "here": "words/w_here.mp3",
  "here it is.": "words/w_here_it_is.mp3",
  "here we go!": "words/w_here_we_go.mp3",
  "here you are": "words/w_here_you_are.mp3",
  "hero": "words/w_hero.mp3",
  "heroine": "words/w_heroine.mp3",
  "hers": "words/w_hers.mp3",
  "hey": "words/w_hey.mp3",
  "hi": "words/w_hi.mp3",
  "hide": "words/w_hide.mp3",
  "hiding": "words/w_hiding.mp3",
  "high": "words/w_high.mp3",
  "hiking": "words/w_hiking.mp3",
  "hill": "words/w_hill.mp3",
  "him": "words/w_him.mp3",
  "hip, hip, hooray!": "words/w_hip_hip_hooray.mp3",
  "hippo": "words/w_hippo.mp3",
  "his": "words/w_his.mp3",
  "history": "words/w_history.mp3",
  "hmm": "words/w_hmm.mp3",
  "hobby": "words/w_hobby.mp3",
  "hold on": "words/w_hold_on.mp3",
  "hole": "words/w_hole.mp3",
  "holiday": "words/w_holiday.mp3",
  "home": "words/w_home.mp3",
  "homework": "words/w_homework.mp3",
  "hood": "words/w_hood.mp3",
  "hooray": "words/w_hooray.mp3",
  "horn": "words/w_horn.mp3",
  "horrible": "words/w_horrible.mp3",
  "horror film": "words/w_horror_film.mp3",
  "horse": "words/w_horse.mp3",
  "hospital": "words/w_hospital.mp3",
  "hot": "words/w_hot.mp3",
  "hot dog": "words/w_hot_dog.mp3",
  "hotel": "words/w_hotel.mp3",
  "hour": "words/w_hour.mp3",
  "house": "words/w_house.mp3",
  "how": "words/w_how.mp3",
  "how about": "words/w_how_about.mp3",
  "how many": "words/w_how_many.mp3",
  "how much": "words/w_how_much.mp3",
  "how old": "words/w_how_old.mp3",
  "hundred": "words/w_hundred.mp3",
  "hungry": "words/w_hungry.mp3",
  "hunt": "words/w_hunt.mp3",
  "hurry up": "words/w_hurry_up.mp3",
  "hurry up!": "words/w_hurry_up_8df8.mp3",
  "hurt": "words/w_hurt.mp3",
  "hybrid rice": "words/w_hybrid_rice.mp3",
  "i": "words/w_i.mp3",
  "i am": "words/w_i_am.mp3",
  "i dare you ...": "words/w_i_dare_you.mp3",
  "i'm": "words/w_i_m.mp3",
  "ice": "words/w_ice.mp3",
  "ice cream": "words/w_ice_cream.mp3",
  "ice-skate": "words/w_ice_skate.mp3",
  "ict": "words/w_ict.mp3",
  "idea": "words/w_idea.mp3",
  "if": "words/w_if.mp3",
  "ill": "words/w_ill.mp3",
  "important": "words/w_important.mp3",
  "in": "words/w_in.mp3",
  "in front of": "words/w_in_front_of.mp3",
  "interesting": "words/w_interesting.mp3",
  "internet": "words/w_internet.mp3",
  "into": "words/w_into.mp3",
  "introduce": "words/w_introduce.mp3",
  "invite": "words/w_invite.mp3",
  "is": "words/w_is.mp3",
  "is not": "words/w_is_not.mp3",
  "island": "words/w_island.mp3",
  "isn't": "words/w_isn_t.mp3",
  "it": "words/w_it.mp3",
  "italian": "words/w_italian.mp3",
  "italy": "words/w_italy.mp3",
  "its": "words/w_its.mp3",
  "jacket": "words/w_jacket.mp3",
  "jam": "words/w_jam.mp3",
  "january": "words/w_january.mp3",
  "japan": "words/w_japan.mp3",
  "jasmine": "words/w_jasmine.mp3",
  "jeans": "words/w_jeans.mp3",
  "jet-ski": "words/w_jet_ski.mp3",
  "job": "words/w_job.mp3",
  "join": "words/w_join.mp3",
  "joy": "words/w_joy.mp3",
  "juice": "words/w_juice.mp3",
  "july": "words/w_july.mp3",
  "jump": "words/w_jump.mp3",
  "jumping": "words/w_jumping.mp3",
  "june": "words/w_june.mp3",
  "just": "words/w_just.mp3",
  "just a minute": "words/w_just_a_minute.mp3",
  "keep": "words/w_keep.mp3",
  "keep to": "words/w_keep_to.mp3",
  "keep to the right": "words/w_keep_to_the_right.mp3",
  "keep your desk clean": "words/w_keep_your_desk_clean.mp3",
  "key": "words/w_key.mp3",
  "kick": "words/w_kick.mp3",
  "kid": "words/w_kid.mp3",
  "kill": "words/w_kill.mp3",
  "kilogram": "words/w_kilogram.mp3",
  "kilometre": "words/w_kilometre.mp3",
  "kind": "words/w_kind.mp3",
  "king": "words/w_king.mp3",
  "kingfisher": "words/w_kingfisher.mp3",
  "kiss": "words/w_kiss.mp3",
  "kitchen": "words/w_kitchen.mp3",
  "kite": "words/w_kite.mp3",
  "kitten": "words/w_kitten.mp3",
  "knee": "words/w_knee.mp3",
  "knife": "words/w_knife.mp3",
  "knock": "words/w_knock.mp3",
  "know": "words/w_know.mp3",
  "koala": "words/w_koala.mp3",
  "kung fu": "words/w_kung_fu.mp3",
  "kung fu panda": "words/w_kung_fu_panda.mp3",
  "l. a. lakers": "words/w_l_a_lakers.mp3",
  "labour day": "words/w_labour_day.mp3",
  "ladder": "words/w_ladder.mp3",
  "lady": "words/w_lady.mp3",
  "lake": "words/w_lake.mp3",
  "lamp": "words/w_lamp.mp3",
  "land": "words/w_land.mp3",
  "language": "words/w_language.mp3",
  "last": "words/w_last.mp3",
  "late": "words/w_late.mp3",
  "later": "words/w_later.mp3",
  "laugh": "words/w_laugh.mp3",
  "laughed": "words/w_laughed.mp3",
  "leaf": "words/w_leaf.mp3",
  "learn": "words/w_learn.mp3",
  "leave": "words/w_leave.mp3",
  "left": "words/w_left.mp3",
  "leg": "words/w_leg.mp3",
  "lesson": "words/w_lesson.mp3",
  "let": "words/w_let.mp3",
  "let us": "words/w_let_us.mp3",
  "let's": "words/w_let_s.mp3",
  "letter": "words/w_letter.mp3",
  "library": "words/w_library.mp3",
  "licked": "words/w_licked.mp3",
  "life": "words/w_life.mp3",
  "light": "words/w_light.mp3",
  "like": "words/w_like.mp3",
  "line": "words/w_line.mp3",
  "lion": "words/w_lion.mp3",
  "listen": "words/w_listen.mp3",
  "listen to": "words/w_listen_to.mp3",
  "listening to music": "words/w_listening_to_music.mp3",
  "little": "words/w_little.mp3",
  "little red riding hood": "words/w_little_red_riding_hood.mp3",
  "live": "words/w_live.mp3",
  "living room": "words/w_living_room.mp3",
  "loch ness": "words/w_loch_ness.mp3",
  "lock": "words/w_lock.mp3",
  "lock out": "words/w_lock_out.mp3",
  "lollipop": "words/w_lollipop.mp3",
  "lolly": "words/w_lolly.mp3",
  "london": "words/w_london.mp3",
  "london zoo": "words/w_london_zoo.mp3",
  "long": "words/w_long.mp3",
  "longer": "words/w_longer.mp3",
  "look": "words/w_look.mp3",
  "look after": "words/w_look_after.mp3",
  "look for": "words/w_look_for.mp3",
  "look up": "words/w_look_up.mp3",
  "lost": "words/w_lost.mp3",
  "lot": "words/w_lot.mp3",
  "lots of": "words/w_lots_of.mp3",
  "loud": "words/w_loud.mp3",
  "love": "words/w_love.mp3",
  "lovely": "words/w_lovely.mp3",
  "lower": "words/w_lower.mp3",
  "luck": "words/w_luck.mp3",
  "lunar": "words/w_lunar.mp3",
  "lunch": "words/w_lunch.mp3",
  "magazine": "words/w_magazine.mp3",
  "make": "words/w_make.mp3",
  "make a snowman": "words/w_make_a_snowman.mp3",
  "man": "words/w_man.mp3",
  "mango": "words/w_mango.mp3",
  "many": "words/w_many.mp3",
  "map": "words/w_map.mp3",
  "march": "words/w_march.mp3",
  "mascot": "words/w_mascot.mp3",
  "mask": "words/w_mask.mp3",
  "maths": "words/w_maths.mp3",
  "maths book": "words/w_maths_book.mp3",
  "matter": "words/w_matter.mp3",
  "may": "words/w_may.mp3",
  "me": "words/w_me.mp3",
  "medicine": "words/w_medicine.mp3",
  "meet": "words/w_meet.mp3",
  "member": "words/w_member.mp3",
  "memory": "words/w_memory.mp3",
  "merry christmas": "words/w_merry_christmas.mp3",
  "message": "words/w_message.mp3",
  "meter": "words/w_meter.mp3",
  "metre": "words/w_metre.mp3",
  "mice": "words/w_mice.mp3",
  "mid-autumn festival": "words/w_mid_autumn_festival.mp3",
  "middle": "words/w_middle.mp3",
  "midnight": "words/w_midnight.mp3",
  "milk": "words/w_milk.mp3",
  "mime": "words/w_mime.mp3",
  "mine": "words/w_mine.mp3",
  "minus": "words/w_minus.mp3",
  "minute": "words/w_minute.mp3",
  "mirror": "words/w_mirror.mp3",
  "miss": "words/w_miss.mp3",
  "mm": "words/w_mm.mp3",
  "mobile phone": "words/w_mobile_phone.mp3",
  "moment": "words/w_moment.mp3",
  "monday": "words/w_monday.mp3",
  "money": "words/w_money.mp3",
  "monkey": "words/w_monkey.mp3",
  "monster": "words/w_monster.mp3",
  "month": "words/w_month.mp3",
  "moon": "words/w_moon.mp3",
  "moon cake": "words/w_moon_cake.mp3",
  "mooncake": "words/w_mooncake.mp3",
  "more": "words/w_more.mp3",
  "morning": "words/w_morning.mp3",
  "moscow": "words/w_moscow.mp3",
  "most": "words/w_most.mp3",
  "mother": "words/w_mother.mp3",
  "mountain": "words/w_mountain.mp3",
  "mouse": "words/w_mouse.mp3",
  "mouth": "words/w_mouth.mp3",
  "move": "words/w_move.mp3",
  "mr": "words/w_mr.mp3",
  "mrs": "words/w_mrs.mp3",
  "ms": "words/w_ms.mp3",
  "much": "words/w_much.mp3",
  "mud": "words/w_mud.mp3",
  "mule": "words/w_mule.mp3",
  "mum": "words/w_mum.mp3",
  "munich": "words/w_munich.mp3",
  "museum": "words/w_museum.mp3",
  "music": "words/w_music.mp3",
  "music class": "words/w_music_class.mp3",
  "music room": "words/w_music_room.mp3",
  "must": "words/w_must.mp3",
  "my": "words/w_my.mp3",
  "myself": "words/w_myself.mp3",
  "name": "words/w_name.mp3",
  "national": "words/w_national.mp3",
  "national day": "words/w_national_day.mp3",
  "native american": "words/w_native_american.mp3",
  "nature": "words/w_nature.mp3",
  "near": "words/w_near.mp3",
  "nearby": "words/w_nearby.mp3",
  "necklace": "words/w_necklace.mp3",
  "need": "words/w_need.mp3",
  "neighbour": "words/w_neighbour.mp3",
  "nessie": "words/w_nessie.mp3",
  "nest": "words/w_nest.mp3",
  "never": "words/w_never.mp3",
  "new": "words/w_new.mp3",
  "new south wales": "words/w_new_south_wales.mp3",
  "new year's day": "words/w_new_year_s_day.mp3",
  "new york": "words/w_new_york.mp3",
  "next": "words/w_next.mp3",
  "next time": "words/w_next_time.mp3",
  "next to": "words/w_next_to.mp3",
  "next week": "words/w_next_week.mp3",
  "nice": "words/w_nice.mp3",
  "nice to meet you.": "words/w_nice_to_meet_you.mp3",
  "night": "words/w_night.mp3",
  "nine": "words/w_nine.mp3",
  "nineteen": "words/w_nineteen.mp3",
  "ninety": "words/w_ninety.mp3",
  "nintendo": "words/w_nintendo.mp3",
  "no": "words/w_no.mp3",
  "no problem": "words/w_no_problem.mp3",
  "nobody": "words/w_nobody.mp3",
  "noise": "words/w_noise.mp3",
  "nonsense": "words/w_nonsense.mp3",
  "noodles": "words/w_noodles.mp3",
  "north": "words/w_north.mp3",
  "north pole": "words/w_north_pole.mp3",
  "nose": "words/w_nose.mp3",
  "not": "words/w_not.mp3",
  "not ... at all": "words/w_not_at_all.mp3",
  "note pad": "words/w_note_pad.mp3",
  "notebook": "words/w_notebook.mp3",
  "nothing": "words/w_nothing.mp3",
  "nottingham": "words/w_nottingham.mp3",
  "november": "words/w_november.mp3",
  "now": "words/w_now.mp3",
  "number": "words/w_number.mp3",
  "nurse": "words/w_nurse.mp3",
  "o'clock": "words/w_o_clock.mp3",
  "ocean": "words/w_ocean.mp3",
  "october": "words/w_october.mp3",
  "of": "words/w_of.mp3",
  "of course": "words/w_of_course.mp3",
  "off": "words/w_off.mp3",
  "officer": "words/w_officer.mp3",
  "often": "words/w_often.mp3",
  "oh": "words/w_oh.mp3",
  "ok": "words/w_ok.mp3",
  "old": "words/w_old.mp3",
  "older": "words/w_older.mp3",
  "olympic": "words/w_olympic.mp3",
  "on": "words/w_on.mp3",
  "on foot": "words/w_on_foot.mp3",
  "on holiday": "words/w_on_holiday.mp3",
  "once": "words/w_once.mp3",
  "one": "words/w_one.mp3",
  "onion": "words/w_onion.mp3",
  "only": "words/w_only.mp3",
  "open": "words/w_open.mp3",
  "opera house": "words/w_opera_house.mp3",
  "opposite": "words/w_opposite.mp3",
  "or": "words/w_or.mp3",
  "orange": "words/w_orange.mp3",
  "other": "words/w_other.mp3",
  "ouch": "words/w_ouch.mp3",
  "our": "words/w_our.mp3",
  "ours": "words/w_ours.mp3",
  "out": "words/w_out.mp3",
  "outgoing": "words/w_outgoing.mp3",
  "outside": "words/w_outside.mp3",
  "over": "words/w_over.mp3",
  "over there": "words/w_over_there.mp3",
  "owl": "words/w_owl.mp3",
  "own": "words/w_own.mp3",
  "p.m.": "words/w_p_m.mp3",
  "pack": "words/w_pack.mp3",
  "pad": "words/w_pad.mp3",
  "page": "words/w_page.mp3",
  "paint": "words/w_paint.mp3",
  "painting": "words/w_painting.mp3",
  "palace": "words/w_palace.mp3",
  "pancake": "words/w_pancake.mp3",
  "panda": "words/w_panda.mp3",
  "pants": "words/w_pants.mp3",
  "papa westray": "words/w_papa_westray.mp3",
  "paper clip": "words/w_paper_clip.mp3",
  "parent": "words/w_parent.mp3",
  "parents": "words/w_parents.mp3",
  "park": "words/w_park.mp3",
  "part": "words/w_part.mp3",
  "party": "words/w_party.mp3",
  "pass": "words/w_pass.mp3",
  "pass by": "words/w_pass_by.mp3",
  "past": "words/w_past.mp3",
  "path": "words/w_path.mp3",
  "pay attention to": "words/w_pay_attention_to.mp3",
  "pe": "words/w_pe.mp3",
  "pe class": "words/w_pe_class.mp3",
  "peace": "words/w_peace.mp3",
  "peanut": "words/w_peanut.mp3",
  "pear": "words/w_pear.mp3",
  "pen": "words/w_pen.mp3",
  "pen pal": "words/w_pen_pal.mp3",
  "pencil": "words/w_pencil.mp3",
  "pencil box": "words/w_pencil_box.mp3",
  "pencil case": "words/w_pencil_case.mp3",
  "people": "words/w_people.mp3",
  "pepper": "words/w_pepper.mp3",
  "pet": "words/w_pet.mp3",
  "phew": "words/w_phew.mp3",
  "phone": "words/w_phone.mp3",
  "phone box": "words/w_phone_box.mp3",
  "phone call": "words/w_phone_call.mp3",
  "photo": "words/w_photo.mp3",
  "photograph": "words/w_photograph.mp3",
  "physical education": "words/w_physical_education.mp3",
  "piano": "words/w_piano.mp3",
  "pick": "words/w_pick.mp3",
  "pick apples": "words/w_pick_apples.mp3",
  "picnic": "words/w_picnic.mp3",
  "picture": "words/w_picture.mp3",
  "piece": "words/w_piece.mp3",
  "pig": "words/w_pig.mp3",
  "pilot": "words/w_pilot.mp3",
  "pineapple": "words/w_pineapple.mp3",
  "ping-pong": "words/w_ping_pong.mp3",
  "pink": "words/w_pink.mp3",
  "pirate": "words/w_pirate.mp3",
  "pizza": "words/w_pizza.mp3",
  "place": "words/w_place.mp3",
  "plan": "words/w_plan.mp3",
  "plane": "words/w_plane.mp3",
  "plant": "words/w_plant.mp3",
  "plaster": "words/w_plaster.mp3",
  "plate": "words/w_plate.mp3",
  "play": "words/w_play.mp3",
  "play basketball": "words/w_play_basketball.mp3",
  "play football": "words/w_play_football.mp3",
  "play ping-pong": "words/w_play_ping_pong.mp3",
  "play sports": "words/w_play_sports.mp3",
  "play the pipa": "words/w_play_the_pipa.mp3",
  "player": "words/w_player.mp3",
  "playground": "words/w_playground.mp3",
  "playing": "words/w_playing.mp3",
  "please": "words/w_please.mp3",
  "plenty": "words/w_plenty.mp3",
  "plenty of": "words/w_plenty_of.mp3",
  "plum": "words/w_plum.mp3",
  "plus": "words/w_plus.mp3",
  "pm": "words/w_pm.mp3",
  "pocket": "words/w_pocket.mp3",
  "poem": "words/w_poem.mp3",
  "polar bear": "words/w_polar_bear.mp3",
  "police": "words/w_police.mp3",
  "police officer": "words/w_police_officer.mp3",
  "police station": "words/w_police_station.mp3",
  "policeman": "words/w_policeman.mp3",
  "polite": "words/w_polite.mp3",
  "pond": "words/w_pond.mp3",
  "pony": "words/w_pony.mp3",
  "pool": "words/w_pool.mp3",
  "poor": "words/w_poor.mp3",
  "pop": "words/w_pop.mp3",
  "popcorn": "words/w_popcorn.mp3",
  "popular": "words/w_popular.mp3",
  "post office": "words/w_post_office.mp3",
  "postcard": "words/w_postcard.mp3",
  "postman": "words/w_postman.mp3",
  "pot": "words/w_pot.mp3",
  "potato": "words/w_potato.mp3",
  "pour": "words/w_pour.mp3",
  "poverty": "words/w_poverty.mp3",
  "precious": "words/w_precious.mp3",
  "present": "words/w_present.mp3",
  "pretty": "words/w_pretty.mp3",
  "price": "words/w_price.mp3",
  "prince": "words/w_prince.mp3",
  "princess": "words/w_princess.mp3",
  "prize": "words/w_prize.mp3",
  "problem": "words/w_problem.mp3",
  "programme": "words/w_programme.mp3",
  "protein": "words/w_protein.mp3",
  "proud": "words/w_proud.mp3",
  "pull": "words/w_pull.mp3",
  "puma ranch": "words/w_puma_ranch.mp3",
  "pupil": "words/w_pupil.mp3",
  "puppy": "words/w_puppy.mp3",
  "purple": "words/w_purple.mp3",
  "put": "words/w_put.mp3",
  "put away": "words/w_put_away.mp3",
  "put on": "words/w_put_on.mp3",
  "puzzle": "words/w_puzzle.mp3",
  "pyjamas": "words/w_pyjamas.mp3",
  "quarter": "words/w_quarter.mp3",
  "queen": "words/w_queen.mp3",
  "quick": "words/w_quick.mp3",
  "quickly": "words/w_quickly.mp3",
  "quiet": "words/w_quiet.mp3",
  "quite a lot": "words/w_quite_a_lot.mp3",
  "rabbit": "words/w_rabbit.mp3",
  "race": "words/w_race.mp3",
  "racing car": "words/w_racing_car.mp3",
  "rain": "words/w_rain.mp3",
  "rainbow": "words/w_rainbow.mp3",
  "rainy": "words/w_rainy.mp3",
  "ranger": "words/w_ranger.mp3",
  "rat": "words/w_rat.mp3",
  "read": "words/w_read.mp3",
  "read books": "words/w_read_books.mp3",
  "reading a book": "words/w_reading_a_book.mp3",
  "ready": "words/w_ready.mp3",
  "really": "words/w_really.mp3",
  "really?": "words/w_really_3f1e.mp3",
  "recorder": "words/w_recorder.mp3",
  "rectangle": "words/w_rectangle.mp3",
  "red": "words/w_red.mp3",
  "remember": "words/w_remember.mp3",
  "reporter": "words/w_reporter.mp3",
  "rest": "words/w_rest.mp3",
  "restaurant": "words/w_restaurant.mp3",
  "rhino": "words/w_rhino.mp3",
  "rice": "words/w_rice.mp3",
  "ride": "words/w_ride.mp3",
  "right": "words/w_right.mp3",
  "right now": "words/w_right_now.mp3",
  "ring": "words/w_ring.mp3",
  "river": "words/w_river.mp3",
  "riverbank": "words/w_riverbank.mp3",
  "roar": "words/w_roar.mp3",
  "robber": "words/w_robber.mp3",
  "robot": "words/w_robot.mp3",
  "rock": "words/w_rock.mp3",
  "rock'n'roll": "words/w_rock_n_roll.mp3",
  "rode": "words/w_rode.mp3",
  "role": "words/w_role.mp3",
  "roll": "words/w_roll.mp3",
  "romantic": "words/w_romantic.mp3",
  "rome": "words/w_rome.mp3",
  "room": "words/w_room.mp3",
  "rope": "words/w_rope.mp3",
  "round": "words/w_round.mp3",
  "rsvp": "words/w_rsvp.mp3",
  "rubber": "words/w_rubber.mp3",
  "rule": "words/w_rule.mp3",
  "ruler": "words/w_ruler.mp3",
  "run": "words/w_run.mp3",
  "run away": "words/w_run_away.mp3",
  "russia": "words/w_russia.mp3",
  "sad": "words/w_sad.mp3",
  "safe": "words/w_safe.mp3",
  "salad": "words/w_salad.mp3",
  "sale": "words/w_sale.mp3",
  "same": "words/w_same.mp3",
  "sand": "words/w_sand.mp3",
  "sand castle": "words/w_sand_castle.mp3",
  "sandwich": "words/w_sandwich.mp3",
  "saturday": "words/w_saturday.mp3",
  "save": "words/w_save.mp3",
  "saw": "words/w_saw.mp3",
  "say": "words/w_say.mp3",
  "saying": "words/w_saying.mp3",
  "scared": "words/w_scared.mp3",
  "scarf": "words/w_scarf.mp3",
  "scene": "words/w_scene.mp3",
  "schedule": "words/w_schedule.mp3",
  "school": "words/w_school.mp3",
  "school uniform": "words/w_school_uniform.mp3",
  "schoolbag": "words/w_schoolbag.mp3",
  "science": "words/w_science.mp3",
  "science fiction": "words/w_science_fiction.mp3",
  "scientist": "words/w_scientist.mp3",
  "scissors": "words/w_scissors.mp3",
  "scotland": "words/w_scotland.mp3",
  "sea": "words/w_sea.mp3",
  "seal": "words/w_seal.mp3",
  "season": "words/w_season.mp3",
  "second": "words/w_second.mp3",
  "second floor": "words/w_second_floor.mp3",
  "secretary": "words/w_secretary.mp3",
  "see": "words/w_see.mp3",
  "see a doctor": "words/w_see_a_doctor.mp3",
  "see a film": "words/w_see_a_film.mp3",
  "see you tomorrow": "words/w_see_you_tomorrow.mp3",
  "sell": "words/w_sell.mp3",
  "send": "words/w_send.mp3",
  "september": "words/w_september.mp3",
  "seven": "words/w_seven.mp3",
  "seventeen": "words/w_seventeen.mp3",
  "seventy": "words/w_seventy.mp3",
  "several": "words/w_several.mp3",
  "shadow": "words/w_shadow.mp3",
  "shake": "words/w_shake.mp3",
  "shake hands": "words/w_shake_hands.mp3",
  "shall": "words/w_shall.mp3",
  "shape": "words/w_shape.mp3",
  "share": "words/w_share.mp3",
  "she": "words/w_she.mp3",
  "sheep": "words/w_sheep.mp3",
  "shell": "words/w_shell.mp3",
  "sheriff": "words/w_sheriff.mp3",
  "sherwood forest": "words/w_sherwood_forest.mp3",
  "ship": "words/w_ship.mp3",
  "shirt": "words/w_shirt.mp3",
  "shock": "words/w_shock.mp3",
  "shoe": "words/w_shoe.mp3",
  "shoot": "words/w_shoot.mp3",
  "shop": "words/w_shop.mp3",
  "shopping mall": "words/w_shopping_mall.mp3",
  "short": "words/w_short.mp3",
  "shorter": "words/w_shorter.mp3",
  "shorts": "words/w_shorts.mp3",
  "should": "words/w_should.mp3",
  "shout": "words/w_shout.mp3",
  "show": "words/w_show.mp3",
  "shy": "words/w_shy.mp3",
  "side": "words/w_side.mp3",
  "signature": "words/w_signature.mp3",
  "silly": "words/w_silly.mp3",
  "silver": "words/w_silver.mp3",
  "sing": "words/w_sing.mp3",
  "sing english songs": "words/w_sing_english_songs.mp3",
  "singapore": "words/w_singapore.mp3",
  "sir": "words/w_sir.mp3",
  "sister": "words/w_sister.mp3",
  "sit": "words/w_sit.mp3",
  "sit down.": "words/w_sit_down.mp3",
  "situation": "words/w_situation.mp3",
  "six": "words/w_six.mp3",
  "sixteen": "words/w_sixteen.mp3",
  "sixth": "words/w_sixth.mp3",
  "sixty": "words/w_sixty.mp3",
  "size": "words/w_size.mp3",
  "skateboard": "words/w_skateboard.mp3",
  "ski": "words/w_ski.mp3",
  "skipping rope": "words/w_skipping_rope.mp3",
  "skirt": "words/w_skirt.mp3",
  "sky": "words/w_sky.mp3",
  "sled": "words/w_sled.mp3",
  "sleep": "words/w_sleep.mp3",
  "sleeping": "words/w_sleeping.mp3",
  "slept": "words/w_slept.mp3",
  "slow": "words/w_slow.mp3",
  "slow down": "words/w_slow_down.mp3",
  "small": "words/w_small.mp3",
  "smaller": "words/w_smaller.mp3",
  "smarter": "words/w_smarter.mp3",
  "smile": "words/w_smile.mp3",
  "snail": "words/w_snail.mp3",
  "snake": "words/w_snake.mp3",
  "snap": "words/w_snap.mp3",
  "snorkel": "words/w_snorkel.mp3",
  "snorkelling": "words/w_snorkelling.mp3",
  "snow": "words/w_snow.mp3",
  "snowman": "words/w_snowman.mp3",
  "snowy": "words/w_snowy.mp3",
  "so": "words/w_so.mp3",
  "so much": "words/w_so_much.mp3",
  "so that": "words/w_so_that.mp3",
  "so what?": "words/w_so_what.mp3",
  "soccer": "words/w_soccer.mp3",
  "sock": "words/w_sock.mp3",
  "sofa": "words/w_sofa.mp3",
  "soft toy": "words/w_soft_toy.mp3",
  "soldier": "words/w_soldier.mp3",
  "some": "words/w_some.mp3",
  "something": "words/w_something.mp3",
  "sometimes": "words/w_sometimes.mp3",
  "song": "words/w_song.mp3",
  "soon": "words/w_soon.mp3",
  "sorrow": "words/w_sorrow.mp3",
  "sorry": "words/w_sorry.mp3",
  "sound": "words/w_sound.mp3",
  "soup": "words/w_soup.mp3",
  "south": "words/w_south.mp3",
  "south china tiger": "words/w_south_china_tiger.mp3",
  "south pole": "words/w_south_pole.mp3",
  "space": "words/w_space.mp3",
  "spacecraft": "words/w_spacecraft.mp3",
  "spaghetti": "words/w_spaghetti.mp3",
  "spain": "words/w_spain.mp3",
  "spanish": "words/w_spanish.mp3",
  "speak": "words/w_speak.mp3",
  "speak english": "words/w_speak_english.mp3",
  "special": "words/w_special.mp3",
  "spend": "words/w_spend.mp3",
  "spider": "words/w_spider.mp3",
  "spiderman": "words/w_spiderman.mp3",
  "spoon": "words/w_spoon.mp3",
  "sport": "words/w_sport.mp3",
  "sports meet": "words/w_sports_meet.mp3",
  "spot": "words/w_spot.mp3",
  "spring": "words/w_spring.mp3",
  "spring festival": "words/w_spring_festival.mp3",
  "square": "words/w_square.mp3",
  "squirrel": "words/w_squirrel.mp3",
  "stage": "words/w_stage.mp3",
  "stamp": "words/w_stamp.mp3",
  "stand": "words/w_stand.mp3",
  "stand on one's head": "words/w_stand_on_one_s_head.mp3",
  "stand up.": "words/w_stand_up.mp3",
  "star": "words/w_star.mp3",
  "starfish": "words/w_starfish.mp3",
  "start": "words/w_start.mp3",
  "stay": "words/w_stay.mp3",
  "stayed": "words/w_stayed.mp3",
  "stick": "words/w_stick.mp3",
  "sticker": "words/w_sticker.mp3",
  "still": "words/w_still.mp3",
  "stitch": "words/w_stitch.mp3",
  "stocking": "words/w_stocking.mp3",
  "stop": "words/w_stop.mp3",
  "story": "words/w_story.mp3",
  "storybook": "words/w_storybook.mp3",
  "straight": "words/w_straight.mp3",
  "strange": "words/w_strange.mp3",
  "strawberry": "words/w_strawberry.mp3",
  "street": "words/w_street.mp3",
  "stretch": "words/w_stretch.mp3",
  "strict": "words/w_strict.mp3",
  "strike": "words/w_strike.mp3",
  "string bean": "words/w_string_bean.mp3",
  "strip": "words/w_strip.mp3",
  "strong": "words/w_strong.mp3",
  "stronger": "words/w_stronger.mp3",
  "stuck": "words/w_stuck.mp3",
  "student": "words/w_student.mp3",
  "studies": "words/w_studies.mp3",
  "study": "words/w_study.mp3",
  "stupid": "words/w_stupid.mp3",
  "subject": "words/w_subject.mp3",
  "subway": "words/w_subway.mp3",
  "such": "words/w_such.mp3",
  "suddenly": "words/w_suddenly.mp3",
  "sugar": "words/w_sugar.mp3",
  "summer": "words/w_summer.mp3",
  "summer holiday": "words/w_summer_holiday.mp3",
  "sun": "words/w_sun.mp3",
  "sunday": "words/w_sunday.mp3",
  "sunglasses": "words/w_sunglasses.mp3",
  "sunny": "words/w_sunny.mp3",
  "super": "words/w_super.mp3",
  "supermarket": "words/w_supermarket.mp3",
  "supersonic": "words/w_supersonic.mp3",
  "superstar": "words/w_superstar.mp3",
  "sure": "words/w_sure.mp3",
  "surprise": "words/w_surprise.mp3",
  "sushi": "words/w_sushi.mp3",
  "sweater": "words/w_sweater.mp3",
  "sweet": "words/w_sweet.mp3",
  "sweet potato": "words/w_sweet_potato.mp3",
  "swim": "words/w_swim.mp3",
  "swimmer": "words/w_swimmer.mp3",
  "swimming": "words/w_swimming.mp3",
  "switch on": "words/w_switch_on.mp3",
  "sydney": "words/w_sydney.mp3",
  "t-shirt": "words/w_t_shirt.mp3",
  "table": "words/w_table.mp3",
  "table tennis": "words/w_table_tennis.mp3",
  "tail": "words/w_tail.mp3",
  "take": "words/w_take.mp3",
  "take a dancing class": "words/w_take_a_dancing_class.mp3",
  "take a deep breath": "words/w_take_a_deep_breath.mp3",
  "take a trip": "words/w_take_a_trip.mp3",
  "take care": "words/w_take_care.mp3",
  "take off": "words/w_take_off.mp3",
  "take out": "words/w_take_out.mp3",
  "take photos": "words/w_take_photos.mp3",
  "take turns": "words/w_take_turns.mp3",
  "talk": "words/w_talk.mp3",
  "talk quietly": "words/w_talk_quietly.mp3",
  "tall": "words/w_tall.mp3",
  "taller": "words/w_taller.mp3",
  "taxi": "words/w_taxi.mp3",
  "tea": "words/w_tea.mp3",
  "teach": "words/w_teach.mp3",
  "teacher": "words/w_teacher.mp3",
  "teacher's desk": "words/w_teacher_s_desk.mp3",
  "teacher's office": "words/w_teacher_s_office.mp3",
  "team": "words/w_team.mp3",
  "telephone": "words/w_telephone.mp3",
  "television": "words/w_television.mp3",
  "tell": "words/w_tell.mp3",
  "telly": "words/w_telly.mp3",
  "ten": "words/w_ten.mp3",
  "test": "words/w_test.mp3",
  "than": "words/w_than.mp3",
  "thank": "words/w_thank.mp3",
  "thanks": "words/w_thanks.mp3",
  "thanksgiving": "words/w_thanksgiving.mp3",
  "that": "words/w_that.mp3",
  "that is": "words/w_that_is.mp3",
  "that's": "words/w_that_s.mp3",
  "that's all right.": "words/w_that_s_all_right.mp3",
  "that's ok.": "words/w_that_s_ok.mp3",
  "the": "words/w_the.mp3",
  "the great wall": "words/w_the_great_wall.mp3",
  "the mayflower": "words/w_the_mayflower.mp3",
  "the poor": "words/w_the_poor.mp3",
  "the uk": "words/w_the_uk.mp3",
  "their": "words/w_their.mp3",
  "theirs": "words/w_theirs.mp3",
  "them": "words/w_them.mp3",
  "then": "words/w_then.mp3",
  "there": "words/w_there.mp3",
  "these": "words/w_these.mp3",
  "they": "words/w_they.mp3",
  "thief": "words/w_thief.mp3",
  "thin": "words/w_thin.mp3",
  "thing": "words/w_thing.mp3",
  "think": "words/w_think.mp3",
  "thinner": "words/w_thinner.mp3",
  "third": "words/w_third.mp3",
  "thirsty": "words/w_thirsty.mp3",
  "thirteen": "words/w_thirteen.mp3",
  "thirtieth": "words/w_thirtieth.mp3",
  "thirty": "words/w_thirty.mp3",
  "this": "words/w_this.mp3",
  "those": "words/w_those.mp3",
  "thought": "words/w_thought.mp3",
  "thousand": "words/w_thousand.mp3",
  "three": "words/w_three.mp3",
  "through": "words/w_through.mp3",
  "throw": "words/w_throw.mp3",
  "thursday": "words/w_thursday.mp3",
  "tick tock": "words/w_tick_tock.mp3",
  "tie": "words/w_tie.mp3",
  "tiger": "words/w_tiger.mp3",
  "till": "words/w_till.mp3",
  "time": "words/w_time.mp3",
  "tired": "words/w_tired.mp3",
  "to": "words/w_to.mp3",
  "toast": "words/w_toast.mp3",
  "today": "words/w_today.mp3",
  "toe": "words/w_toe.mp3",
  "together": "words/w_together.mp3",
  "tomato": "words/w_tomato.mp3",
  "tomorrow": "words/w_tomorrow.mp3",
  "tonight": "words/w_tonight.mp3",
  "too": "words/w_too.mp3",
  "took": "words/w_took.mp3",
  "took pictures": "words/w_took_pictures.mp3",
  "tooth": "words/w_tooth.mp3",
  "top": "words/w_top.mp3",
  "touch": "words/w_touch.mp3",
  "tour": "words/w_tour.mp3",
  "tourist": "words/w_tourist.mp3",
  "tourist office": "words/w_tourist_office.mp3",
  "towel": "words/w_towel.mp3",
  "town": "words/w_town.mp3",
  "toy": "words/w_toy.mp3",
  "traffic": "words/w_traffic.mp3",
  "traffic lights": "words/w_traffic_lights.mp3",
  "train": "words/w_train.mp3",
  "train station": "words/w_train_station.mp3",
  "trainer": "words/w_trainer.mp3",
  "travel": "words/w_travel.mp3",
  "treat": "words/w_treat.mp3",
  "tree": "words/w_tree.mp3",
  "triangle": "words/w_triangle.mp3",
  "trick": "words/w_trick.mp3",
  "trick or treat": "words/w_trick_or_treat.mp3",
  "trip": "words/w_trip.mp3",
  "trousers": "words/w_trousers.mp3",
  "true": "words/w_true.mp3",
  "try": "words/w_try.mp3",
  "try on": "words/w_try_on.mp3",
  "tuesday": "words/w_tuesday.mp3",
  "tummy": "words/w_tummy.mp3",
  "turkey": "words/w_turkey.mp3",
  "turn": "words/w_turn.mp3",
  "turn off": "words/w_turn_off.mp3",
  "turn on": "words/w_turn_on.mp3",
  "turpan": "words/w_turpan.mp3",
  "tv": "words/w_tv.mp3",
  "twelfth": "words/w_twelfth.mp3",
  "twelve": "words/w_twelve.mp3",
  "twentieth": "words/w_twentieth.mp3",
  "twenty": "words/w_twenty.mp3",
  "twenty-first": "words/w_twenty_first.mp3",
  "twenty-third": "words/w_twenty_third.mp3",
  "twin towers": "words/w_twin_towers.mp3",
  "two": "words/w_two.mp3",
  "type": "words/w_type.mp3",
  "ufo": "words/w_ufo.mp3",
  "uh huh": "words/w_uh_huh.mp3",
  "uk": "words/w_uk.mp3",
  "umbrella": "words/w_umbrella.mp3",
  "uncle": "words/w_uncle.mp3",
  "under": "words/w_under.mp3",
  "understand": "words/w_understand.mp3",
  "unhappy": "words/w_unhappy.mp3",
  "uniform": "words/w_uniform.mp3",
  "university": "words/w_university.mp3",
  "until": "words/w_until.mp3",
  "up": "words/w_up.mp3",
  "upstairs": "words/w_upstairs.mp3",
  "us": "words/w_us.mp3",
  "usa": "words/w_usa.mp3",
  "use": "words/w_use.mp3",
  "used": "words/w_used.mp3",
  "usually": "words/w_usually.mp3",
  "vacation": "words/w_vacation.mp3",
  "vanilla": "words/w_vanilla.mp3",
  "vegetable": "words/w_vegetable.mp3",
  "very much": "words/w_very_much.mp3",
  "village": "words/w_village.mp3",
  "visit": "words/w_visit.mp3",
  "voice": "words/w_voice.mp3",
  "wait": "words/w_wait.mp3",
  "wait a moment": "words/w_wait_a_moment.mp3",
  "wake": "words/w_wake.mp3",
  "wake up": "words/w_wake_up.mp3",
  "walk": "words/w_walk.mp3",
  "walk off": "words/w_walk_off.mp3",
  "wall": "words/w_wall.mp3",
  "want": "words/w_want.mp3",
  "war": "words/w_war.mp3",
  "wardrobe": "words/w_wardrobe.mp3",
  "warm": "words/w_warm.mp3",
  "warning": "words/w_warning.mp3",
  "wash": "words/w_wash.mp3",
  "wash my clothes": "words/w_wash_my_clothes.mp3",
  "washed": "words/w_washed.mp3",
  "watch": "words/w_watch.mp3",
  "watch out": "words/w_watch_out.mp3",
  "watch tv": "words/w_watch_tv.mp3",
  "watched": "words/w_watched.mp3",
  "water": "words/w_water.mp3",
  "water bottle": "words/w_water_bottle.mp3",
  "watermelon": "words/w_watermelon.mp3",
  "way": "words/w_way.mp3",
  "we": "words/w_we.mp3",
  "we will": "words/w_we_will.mp3",
  "we'll": "words/w_we_ll.mp3",
  "wear": "words/w_wear.mp3",
  "weather": "words/w_weather.mp3",
  "web": "words/w_web.mp3",
  "website": "words/w_website.mp3",
  "wednesday": "words/w_wednesday.mp3",
  "week": "words/w_week.mp3",
  "weekend": "words/w_weekend.mp3",
  "weight": "words/w_weight.mp3",
  "welcome": "words/w_welcome.mp3",
  "well": "words/w_well.mp3",
  "well done!": "words/w_well_done.mp3",
  "went": "words/w_went.mp3",
  "went camping": "words/w_went_camping.mp3",
  "went fishing": "words/w_went_fishing.mp3",
  "west": "words/w_west.mp3",
  "wham": "words/w_wham.mp3",
  "what": "words/w_what.mp3",
  "what about": "words/w_what_about.mp3",
  "what is": "words/w_what_is.mp3",
  "what time is it?": "words/w_what_time_is_it.mp3",
  "what's": "words/w_what_s.mp3",
  "what's the matter?": "words/w_what_s_the_matter.mp3",
  "when": "words/w_when.mp3",
  "where": "words/w_where.mp3",
  "which": "words/w_which.mp3",
  "while": "words/w_while.mp3",
  "white": "words/w_white.mp3",
  "whiteboard": "words/w_whiteboard.mp3",
  "who": "words/w_who.mp3",
  "who is": "words/w_who_is.mp3",
  "who's": "words/w_who_s.mp3",
  "whole grains": "words/w_whole_grains.mp3",
  "whose": "words/w_whose.mp3",
  "why": "words/w_why.mp3",
  "wild": "words/w_wild.mp3",
  "will": "words/w_will.mp3",
  "win": "words/w_win.mp3",
  "wind": "words/w_wind.mp3",
  "window": "words/w_window.mp3",
  "windy": "words/w_windy.mp3",
  "winner": "words/w_winner.mp3",
  "winter": "words/w_winter.mp3",
  "wise": "words/w_wise.mp3",
  "wish": "words/w_wish.mp3",
  "with": "words/w_with.mp3",
  "without": "words/w_without.mp3",
  "wizard": "words/w_wizard.mp3",
  "woke": "words/w_woke.mp3",
  "wolf": "words/w_wolf.mp3",
  "wolfie": "words/w_wolfie.mp3",
  "woman": "words/w_woman.mp3",
  "won't": "words/w_won_t.mp3",
  "wonderful": "words/w_wonderful.mp3",
  "woods": "words/w_woods.mp3",
  "word": "words/w_word.mp3",
  "word book": "words/w_word_book.mp3",
  "work": "words/w_work.mp3",
  "worker": "words/w_worker.mp3",
  "world": "words/w_world.mp3",
  "worried": "words/w_worried.mp3",
  "worry": "words/w_worry.mp3",
  "wow": "words/w_wow.mp3",
  "wrap": "words/w_wrap.mp3",
  "wrapping paper": "words/w_wrapping_paper.mp3",
  "write": "words/w_write.mp3",
  "writer": "words/w_writer.mp3",
  "wrong": "words/w_wrong.mp3",
  "x-ray": "words/w_x_ray.mp3",
  "yeah": "words/w_yeah.mp3",
  "year": "words/w_year.mp3",
  "yellow": "words/w_yellow.mp3",
  "yes": "words/w_yes.mp3",
  "yesterday": "words/w_yesterday.mp3",
  "yippee": "words/w_yippee.mp3",
  "you": "words/w_you.mp3",
  "young": "words/w_young.mp3",
  "younger": "words/w_younger.mp3",
  "your": "words/w_your.mp3",
  "yours": "words/w_yours.mp3",
  "yoyo": "words/w_yoyo.mp3",
  "yuk": "words/w_yuk.mp3",
  "yum": "words/w_yum.mp3",
  "yummy": "words/w_yummy.mp3",
  "zebra": "words/w_zebra.mp3",
  "zero": "words/w_zero.mp3",
  "zoo": "words/w_zoo.mp3"
};
  return { WORD_AUDIO_MAP };
})();

// === Module: data/math_curriculum.js ===
const __mathCurriculum = (() => {
/**
 * 小学 1–6 年级课标口算生成器 + 针对性易错干扰项 + 策略算术倍增门
 * 保证每道题 3 个选项严格互异、整数/小数/分数表达清晰、适合在 9:16 门框中大字展示。
 */

const MATH_GRADES = [
  { id: 'g1', grade: 1, label: '一年级', short: '1年级', desc: '20以内加减 · 凑十法' },
  { id: 'g2', grade: 2, label: '二年级', short: '2年级', desc: '百以内加减 · 九九乘法' },
  { id: 'g3', grade: 3, label: '三年级', short: '3年级', desc: '表内除法 · 两位数×一位数' },
  { id: 'g4', grade: 4, label: '四年级', short: '4年级', desc: '三位数加减 · 两位数乘法' },
  { id: 'g5', grade: 5, label: '五年级', short: '5年级', desc: '小数四则 · 简易方程求 x' },
  { id: 'g6', grade: 6, label: '六年级', short: '6年级', desc: '分数百分数 · 常见平方速算' },
];

const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const shuffle = (arr) => {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

function buildNumericDistractors(answer, deltas = [-1, 1, -2, 2, -10, 10, -3, 3], allowZero = true) {
  const minVal = allowZero ? 0 : 1;
  const set = new Set([String(answer)]);
  const pool = shuffle(deltas);
  for (const d of pool) {
    const cand = answer + d;
    if (cand >= minVal && !set.has(String(cand))) {
      set.add(String(cand));
      if (set.size >= 3) break;
    }
  }
  let step = 1;
  while (set.size < 3) {
    const cand = answer + step;
    if (cand >= minVal) set.add(String(cand));
    step = step > 0 ? -step : -step + 1;
  }
  return Array.from(set).filter((v) => v !== String(answer)).slice(0, 2);
}

function makeG1() {
  const kind = randInt(0, 2);
  if (kind === 0) {
    // 凑十或 20 以内进位加
    const a = randInt(5, 9);
    const b = randInt(11 - a, 9);
    const ans = a + b;
    return {
      prompt: `${a} + ${b} = ?`,
      answer: String(ans),
      distractors: buildNumericDistractors(ans, [-1, 1, -2, 2, 10, -10]),
      explain: `${a} + ${b} = ${ans}`,
    };
  }
  if (kind === 1) {
    // 20 以内退位减
    const a = randInt(11, 18);
    const b = randInt((a % 10) + 1, 9);
    const ans = a - b;
    return {
      prompt: `${a} - ${b} = ?`,
      answer: String(ans),
      distractors: buildNumericDistractors(ans, [-1, 1, -2, 2, 10]),
      explain: `${a} - ${b} = ${ans}`,
    };
  }
  // 凑十填空
  const a = randInt(1, 9);
  const ans = 10 - a;
  return {
    prompt: `${a} + ( ? ) = 10`,
    answer: String(ans),
    distractors: buildNumericDistractors(ans, [-1, 1, -2, 2], false),
    explain: `${a} + ${ans} = 10`,
  };
}

function makeG2() {
  const kind = randInt(0, 2);
  if (kind === 0) {
    // 九九乘法口诀
    const a = randInt(2, 9);
    const b = randInt(2, 9);
    const ans = a * b;
    const near = [
      (a - 1) * b, (a + 1) * b, a * (b - 1), a * (b + 1),
      ans + 10, ans - 10, ans + 1, ans - 1,
    ].map((x) => x - ans).filter((d) => d !== 0);
    return {
      prompt: `${a} × ${b} = ?`,
      answer: String(ans),
      distractors: buildNumericDistractors(ans, near, false),
      explain: `${a} × ${b} = ${ans}`,
    };
  }
  if (kind === 1) {
    const a = randInt(24, 78);
    const b = randInt(13, 95 - a);
    const ans = a + b;
    return {
      prompt: `${a} + ${b} = ?`,
      answer: String(ans),
      distractors: buildNumericDistractors(ans, [-10, 10, -1, 1, -9, 9]),
      explain: `${a} + ${b} = ${ans}`,
    };
  }
  const a = randInt(45, 96);
  const b = randInt(15, a - 12);
  const ans = a - b;
  return {
    prompt: `${a} - ${b} = ?`,
    answer: String(ans),
    distractors: buildNumericDistractors(ans, [-10, 10, -1, 1, -2, 2]),
    explain: `${a} - ${b} = ${ans}`,
  };
}

function makeG3() {
  const kind = randInt(0, 2);
  if (kind === 0) {
    // 表内除法
    const b = randInt(2, 9);
    const q = randInt(2, 9);
    const a = b * q;
    return {
      prompt: `${a} ÷ ${b} = ?`,
      answer: String(q),
      distractors: buildNumericDistractors(q, [-1, 1, -2, 2, 3], false),
      explain: `${a} ÷ ${b} = ${q}`,
    };
  }
  if (kind === 1) {
    // 两位数乘一位数
    const a = randInt(12, 38);
    const b = randInt(3, 8);
    const ans = a * b;
    return {
      prompt: `${a} × ${b} = ?`,
      answer: String(ans),
      distractors: buildNumericDistractors(ans, [-10, 10, -b, b, -2, 2], false),
      explain: `${a} × ${b} = ${ans}`,
    };
  }
  // 整十/整百连加
  const a = randInt(2, 8) * 100;
  const b = randInt(1, 7) * 100;
  const ans = a + b;
  return {
    prompt: `${a} + ${b} = ?`,
    answer: String(ans),
    distractors: buildNumericDistractors(ans, [-100, 100, -200, 200, -10, 10]),
    explain: `${a} + ${b} = ${ans}`,
  };
}

function makeG4() {
  const kind = randInt(0, 2);
  if (kind === 0) {
    // 两位数×两位数（整十或凑整巧算）
    const pairs = [
      [25, 4], [25, 8], [25, 12], [25, 16], [125, 8],
      [15, 12], [18, 15], [24, 15], [12, 14], [16, 15], [14, 15],
    ];
    const [a, b] = pick(pairs);
    const ans = a * b;
    return {
      prompt: `${a} × ${b} = ?`,
      answer: String(ans),
      distractors: buildNumericDistractors(ans, [-10, 10, -20, 20, -100, 100], false),
      explain: `${a} × ${b} = ${ans}`,
    };
  }
  if (kind === 1) {
    // 混合运算优先级
    const a = randInt(12, 40);
    const b = randInt(3, 8);
    const c = randInt(2, 7);
    const ans = a + b * c;
    const trap = (a + b) * c; // 经典先加后乘错误
    const deltas = [trap - ans, -10, 10, -2, 2].filter((d) => d !== 0);
    return {
      prompt: `${a} + ${b} × ${c} = ?`,
      answer: String(ans),
      distractors: buildNumericDistractors(ans, deltas, false),
      explain: `先乘除后加减：${a} + ${b * c} = ${ans}`,
    };
  }
  const a = randInt(180, 520);
  const b = randInt(110, 390);
  const ans = a + b;
  return {
    prompt: `${a} + ${b} = ?`,
    answer: String(ans),
    distractors: buildNumericDistractors(ans, [-100, 100, -10, 10, -20, 20]),
    explain: `${a} + ${b} = ${ans}`,
  };
}

function makeG5() {
  const kind = randInt(0, 2);
  if (kind === 0) {
    // 小数乘法（整数化后再缩一位或两位）
    const aTenths = pick([12, 15, 25, 35, 45, 5, 8, 6]);
    const b = randInt(2, 6);
    const aStr = (aTenths / 10).toFixed(1);
    const ans = Number(((aTenths * b) / 10).toFixed(1));
    const trapA = Number((ans * 10).toFixed(1));
    const trapB = Number(Math.max(0.2, ans + 0.5).toFixed(1));
    const trapC = Number(Math.max(0.2, ans - 0.5).toFixed(1));
    const trapD = Number((ans + 1).toFixed(1));
    const dist = [];
    for (const t of [trapA, trapB, trapC, trapD]) {
      const s = String(t);
      if (s !== String(ans) && !dist.includes(s)) dist.push(s);
    }
    return {
      prompt: `${aStr} × ${b} = ?`,
      answer: String(ans),
      distractors: dist.slice(0, 2),
      explain: `${aStr} × ${b} = ${ans}`,
    };
  }
  if (kind === 1) {
    // 简易方程求 x
    const x = randInt(3, 18);
    const k = randInt(2, 5);
    const offset = randInt(4, 15);
    const rhs = k * x + offset;
    return {
      prompt: `${k}x + ${offset} = ${rhs}, x=?`,
      answer: String(x),
      distractors: buildNumericDistractors(x, [-1, 1, -2, 2, 3], false),
      explain: `${k}×${x} + ${offset} = ${rhs}`,
    };
  }
  // 小数加减
  const a = randInt(15, 85);
  const b = randInt(12, 65);
  const sum = ((a + b) / 10).toFixed(1).replace(/\.0$/, '');
  const d1 = ((a + b + 10) / 10).toFixed(1).replace(/\.0$/, '');
  const d2 = ((Math.max(10, a + b - 5)) / 10).toFixed(1).replace(/\.0$/, '');
  const dist = [d1, d2, String(Number(sum) + 2)].filter((s) => s !== sum).slice(0, 2);
  return {
    prompt: `${(a / 10).toFixed(1)} + ${(b / 10).toFixed(1)} = ?`,
    answer: sum,
    distractors: dist,
    explain: `${(a / 10).toFixed(1)} + ${(b / 10).toFixed(1)} = ${sum}`,
  };
}

function makeG6() {
  const kind = randInt(0, 2);
  if (kind === 0) {
    // 常见分数/小数/百分数互化或速算
    const table = [
      { prompt: '25% × 36 = ?', ans: '9', dist: ['12', '8'] },
      { prompt: '20% × 45 = ?', ans: '9', dist: ['10', '15'] },
      { prompt: '50% × 68 = ?', ans: '34', dist: ['32', '24'] },
      { prompt: '75% × 16 = ?', ans: '12', dist: ['10', '8'] },
      { prompt: '1/4 + 3/4 = ?', ans: '1', dist: ['1/2', '4/8'] },
      { prompt: '3/5 = ( ? )%', ans: '60', dist: ['35', '75'] },
      { prompt: '3/4 = ( ? )%', ans: '75', dist: ['65', '80'] },
      { prompt: '1/8 = ( ? )%', ans: '12.5', dist: ['18', '25'] },
      { prompt: '3/8 = ( ? )', ans: '0.375', dist: ['0.38', '0.625'] },
      { prompt: '12² = ?', ans: '144', dist: ['124', '164'] },
      { prompt: '15² = ?', ans: '225', dist: ['215', '255'] },
      { prompt: '25² = ?', ans: '625', dist: ['525', '650'] },
      { prompt: '3.14 × 4 = ?', ans: '12.56', dist: ['12.46', '13.56'] },
      { prompt: '3.14 × 2 = ?', ans: '6.28', dist: ['6.18', '6.48'] },
    ];
    const row = pick(table);
    return {
      prompt: row.prompt,
      answer: row.ans,
      distractors: row.dist,
      explain: `${row.prompt.replace('?', row.ans)}`,
    };
  }
  if (kind === 1) {
    // 比与比例
    const k = randInt(2, 6);
    const a = randInt(2, 5);
    const b = randInt(3, 7);
    const ans = b * k;
    return {
      prompt: `${a} : ${b} = ${a * k} : ?`,
      answer: String(ans),
      distractors: buildNumericDistractors(ans, [-k, k, -2, 2, -1, 1], false),
      explain: `比值不变，扩大 ${k} 倍得 ${ans}`,
    };
  }
  // 整数巧算
  const n = pick([11, 13, 14, 16, 17, 18, 19]);
  const ans = n * n;
  return {
    prompt: `${n} × ${n} = ?`,
    answer: String(ans),
    distractors: buildNumericDistractors(ans, [-10, 10, -2, 2, -20, 20], false),
    explain: `${n}² = ${ans}`,
  };
}

const GENERATORS = { g1: makeG1, g2: makeG2, g3: makeG3, g4: makeG4, g5: makeG5, g6: makeG6 };

function generateMathQuestion(gradeId = 'g2') {
  const gen = GENERATORS[gradeId] || makeG2;
  const q = gen();
  const options = shuffle([
    { label: q.answer, isCorrect: true },
    { label: q.distractors[0], isCorrect: false },
    { label: q.distractors[1], isCorrect: false },
  ]);
  return {
    id: `math_${gradeId}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    subject: 'math',
    mode: 'math_calc',
    prompt: q.prompt,
    answer: q.answer,
    explain: q.explain,
    options,
  };
}

/**
 * 策略算术门（2 车道，借鉴 gate-legion）：
 * 根据当前 squadCount 动态构造有清晰博弈感的两扇增益门，确保不会出现两门同值或算力溢出。
 */
function generateStrategyGate(squadCount = 6) {
  const n = Math.max(1, squadCount);
  let good, alt;
  if (n <= 7) {
    const addBig = randInt(6, 10);
    good = { label: `+${addBig} 队员`, apply: (c) => c + addBig, delta: addBig, badge: '增援' };
    alt = { label: '×2 翻倍', apply: (c) => c * 2, delta: n, badge: '倍增' };
  } else if (n <= 22) {
    const addMed = randInt(4, 9);
    good = { label: '×2 翻倍', apply: (c) => c * 2, delta: n, badge: '超值' };
    alt = { label: `+${addMed} 队员`, apply: (c) => c + addMed, delta: addMed, badge: '稳健' };
  } else {
    const addSmall = randInt(8, 14);
    good = { label: '×2 翻倍', apply: (c) => c * 2, delta: n, badge: '倍增' };
    alt = { label: `+${addSmall} 队员`, apply: (c) => c + addSmall, delta: addSmall, badge: '补给' };
  }
  const pair = Math.random() < 0.5 ? [good, alt] : [alt, good];
  return {
    isStrategy: true,
    lanes: 2,
    prompt: '⚡ 策略增益门！选收益更高的一侧！',
    options: pair,
  };
}
  return { MATH_GRADES, generateMathQuestion, generateStrategyGate };
})();

// === Module: js/edu_core.js ===
const __eduCore = (() => {
  const { createEmptyCard, fsrs, generatorParameters, Rating } = __tsFsrs;
  const { EDITIONS, SEMESTERS, CONFUSABLE_CLUSTERS, getEditionUnits, getEditionWords, getUnitById, getWordById } = __wordbooks;
  const { MATH_GRADES, generateMathQuestion, generateStrategyGate } = __mathCurriculum;
/**
 * 通用小学双科教学内核（edu_core.js）
 * - 英语：PEP（851词）⇄ Join In（1,456词）双教材 16 册 + ts-fsrs v5.2.3 遗忘曲线调度 + 50+ 易混干扰簇 + 3种跑酷题型
 * - 数学：1–6 年级课标口算生成器 + 针对性易错干扰项
 * - 4 位原创小鱼干员被动技能 + 双科持久化进度与 15 分钟护眼提醒
 */





const STORAGE_KEY = 'xiaoyu_gate_rush_v1';

const scheduler = fsrs(generatorParameters({
  enable_fuzz: true,
  enable_short_term: true,
}));

const HEROES = [
  {
    id: 'fish_captain',
    name: '小鱼队长',
    tag: '连对增员 +1',
    desc: '初始 6 名队员，每次连续答对额外多召唤 +1 位小鱼队友。',
    price: 0,
    startSquad: 6,
    startShield: 0,
    boostBonus: 1.0,
    coinBonus: 1.0,
    bountyBonus: 1.0,
    speedGrace: 1.0,
    accent: '#00B4D8',
  },
  {
    id: 'bubble_knight',
    name: '团团骑士',
    tag: '开局 1 层护盾',
    desc: '开局自带 1 层泡泡护盾，首次撞错门免扣队员，稳扎稳打！',
    price: 0,
    startSquad: 6,
    startShield: 1,
    boostBonus: 1.0,
    coinBonus: 1.0,
    bountyBonus: 1.0,
    speedGrace: 1.0,
    accent: '#FF7A00',
  },
  {
    id: 'spark_cat',
    name: '喵呜技师',
    tag: '氮气 +35% · 星币 +15%',
    desc: '每次答对彩虹氮气加速延长 35%，本局星币结算额外 +15%。',
    price: 40,
    startSquad: 6,
    startShield: 0,
    boostBonus: 1.35,
    coinBonus: 1.15,
    bountyBonus: 1.0,
    speedGrace: 1.0,
    accent: '#EC4899',
  },
  {
    id: 'star_deer',
    name: '鹿鸣星使',
    tag: '盲听 +25% · 宽容减速',
    desc: '从容观察路况（门速微降 12%），盲听冲刺赏金额外 +25%。',
    price: 60,
    startSquad: 6,
    startShield: 0,
    boostBonus: 1.0,
    coinBonus: 1.05,
    bountyBonus: 1.25,
    speedGrace: 0.88,
    accent: '#8B5CF6',
  },
];

const ENGLISH_MODES = [
  { id: 'zh_to_en', label: '看义撞词', desc: '静默读中文释义 · 撞破正确英文门' },
  { id: 'en_to_zh', label: '看词撞义', desc: '看英文单词 · 撞破正确中文门' },
  { id: 'listen_en', label: '盲听冲刺 +35%', desc: '仅听美音发音 · 盲选英文光门高赏金' },
];

const SPEED_MODES = [
  { id: 'relaxed', label: '轻松', desc: '低年级友好' },
  { id: 'normal', label: '标准', desc: '推荐节奏' },
  { id: 'turbo', label: '极速', desc: '冲榜挑战' },
];

const DEFAULT_SAVE = {
  subject: 'english',       // 'english' | 'math'
  edition: 'pep',           // 'pep' | 'joinin'
  semester: 'g3s1',
  unitId: 'g3s1-u1',
  engScope: 'unit',         // 'unit' | 'semester' | 'wrong'
  engMode: 'zh_to_en',      // 'zh_to_en' | 'en_to_zh' | 'listen_en'
  mathGrade: 'g2',
  speed: 'normal',
  heroId: 'fish_captain',
  stars: 50,
  totalRuns: 0,
  bestScore: 0,
  unlockedHeroes: ['fish_captain', 'bubble_knight'],
  wrongWords: {},           // edition -> [wordId...]
  wrongMath: [],            // [{ prompt, answer, explain }]
  fsrsCards: {},            // wordId -> serialized FSRS card
  playSecondsToday: 0,
  lastPlayDate: '',
};

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function loadSave() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_SAVE, lastPlayDate: todayKey() };
    }
    const parsed = JSON.parse(raw);
    const merged = {
      ...DEFAULT_SAVE,
      ...parsed,
      wrongWords: { ...(parsed.wrongWords || {}) },
      fsrsCards: { ...(parsed.fsrsCards || {}) },
      unlockedHeroes: Array.isArray(parsed.unlockedHeroes)
        ? Array.from(new Set(['fish_captain', 'bubble_knight', ...parsed.unlockedHeroes]))
        : [...DEFAULT_SAVE.unlockedHeroes],
    };
    if (merged.lastPlayDate !== todayKey()) {
      merged.playSecondsToday = 0;
      merged.lastPlayDate = todayKey();
    }
    return merged;
  } catch {
    return { ...DEFAULT_SAVE, lastPlayDate: todayKey() };
  }
}

function persistSave(save) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {}
}

function getHero(heroId) {
  return HEROES.find((h) => h.id === heroId) || HEROES[0];
}

function getUnitsForSemester(edition, semesterId) {
  return getEditionUnits(edition).filter((u) => (u.grade || u.semester) === semesterId);
}

// 简易编辑距离（用于挑最像的易混单词）
function levenshtein(a, b) {
  const m = a.length, n = b.length;
  const dp = Array.from({ length: m + 1 }, (_, i) => [i]);
  for (let j = 1; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

const CONFUSABLE_LOOKUP = (() => {
  const map = new Map();
  for (const group of CONFUSABLE_CLUSTERS) {
    for (const w of group) {
      const k = w.toLowerCase();
      if (!map.has(k)) map.set(k, new Set());
      for (const peer of group) {
        if (peer.toLowerCase() !== k) map.get(k).add(peer.toLowerCase());
      }
    }
  }
  return map;
})();

function pickConfusableWords(target, poolWords, need = 2) {
  const targetEn = target.en.toLowerCase();
  const targetZh = target.zh.trim();
  const candidates = poolWords.filter(
    (w) => w.id !== target.id && w.en.toLowerCase() !== targetEn && w.zh.trim() !== targetZh
  );

  const clusterPeers = CONFUSABLE_LOOKUP.get(targetEn) || new Set();
  const scored = candidates.map((w) => {
    const en = w.en.toLowerCase();
    let score = 0;
    if (clusterPeers.has(en)) score += 100;
    const dist = levenshtein(targetEn, en);
    score += Math.max(0, 12 - dist * 2);
    if (en[0] === targetEn[0]) score += 4;
    if (en.slice(-2) === targetEn.slice(-2)) score += 3;
    if (Math.abs(en.length - targetEn.length) <= 1) score += 2;
    return { w, score: score + Math.random() * 1.8 };
  });

  scored.sort((a, b) => b.score - a.score);
  const chosen = [];
  const seenEn = new Set([targetEn]);
  const seenZh = new Set([targetZh]);

  for (const item of scored) {
    const en = item.w.en.toLowerCase();
    const zh = item.w.zh.trim();
    if (seenEn.has(en) || seenZh.has(zh)) continue;
    seenEn.add(en);
    seenZh.add(zh);
    chosen.push(item.w);
    if (chosen.length >= need) break;
  }
  return chosen;
}

function shuffle(arr) {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function buildEnglishPool(save) {
  const edition = save.edition || 'pep';
  const allEditionWords = getEditionWords(edition);

  if (save.engScope === 'wrong') {
    const ids = save.wrongWords?.[edition] || [];
    const list = ids.map((id) => getWordById(id)).filter(Boolean);
    if (list.length >= 3) return { targetPool: list, distractorPool: allEditionWords };
  }

  if (save.engScope === 'semester') {
    const units = getUnitsForSemester(edition, save.semester);
    const words = units.flatMap((u) => u.words);
    if (words.length >= 3) return { targetPool: words, distractorPool: allEditionWords };
  }

  const unit = getUnitById(save.unitId) || getUnitsForSemester(edition, save.semester)[0] || getEditionUnits(edition)[0];
  return {
    targetPool: unit ? unit.words : allEditionWords.slice(0, 12),
    distractorPool: allEditionWords,
  };
}

function selectNextEnglishWord(save, usedIds) {
  const { targetPool, distractorPool } = buildEnglishPool(save);
  const wrongSet = new Set(save.wrongWords?.[save.edition] || []);
  const now = Date.now();

  let candidates = targetPool.filter((w) => !usedIds.has(w.id));
  if (!candidates.length) candidates = targetPool;

  // FSRS 到期 & 错词优先加权排序
  const ranked = candidates.map((w) => {
    let prio = Math.random() * 4;
    if (wrongSet.has(w.id)) prio += 12;
    const rawCard = save.fsrsCards?.[w.id];
    if (!rawCard) {
      prio += 6;
    } else if (rawCard.due && new Date(rawCard.due).getTime() <= now) {
      prio += 10;
    }
    return { w, prio };
  });
  ranked.sort((a, b) => b.prio - a.prio);
  const target = ranked[0].w;
  const distractors = pickConfusableWords(target, distractorPool, 2);

  const mode = save.engMode || 'zh_to_en';
  let prompt = target.zh;
  let options = [];

  if (mode === 'en_to_zh') {
    prompt = target.en;
    options = shuffle([
      { label: target.zh, isCorrect: true, word: target },
      ...distractors.map((d) => ({ label: d.zh, isCorrect: false, word: d })),
    ]);
  } else {
    // zh_to_en 或 listen_en：选项是英文词
    prompt = mode === 'listen_en' ? '🔊 听美音选单词' : target.zh;
    options = shuffle([
      { label: target.en, isCorrect: true, word: target },
      ...distractors.map((d) => ({ label: d.en, isCorrect: false, word: d })),
    ]);
  }

  return {
    id: target.id,
    subject: 'english',
    mode,
    word: target,
    prompt,
    answer: mode === 'en_to_zh' ? target.zh : target.en,
    explain: `${target.en} · ${target.zh}`,
    options,
  };
}

function recordEnglishAnswer(save, wordObj, isCorrect) {
  if (!wordObj?.id) return;
  const edition = save.edition || 'pep';
  if (!save.wrongWords[edition]) save.wrongWords[edition] = [];
  const list = save.wrongWords[edition];

  if (isCorrect) {
    const idx = list.indexOf(wordObj.id);
    if (idx !== -1) list.splice(idx, 1);
  } else if (!list.includes(wordObj.id)) {
    list.unshift(wordObj.id);
    if (list.length > 80) list.pop();
  }

  try {
    const raw = save.fsrsCards[wordObj.id];
    const card = raw ? { ...createEmptyCard(), ...raw, due: new Date(raw.due) } : createEmptyCard();
    const rating = isCorrect ? Rating.Good : Rating.Again;
    const next = scheduler.next(card, new Date(), rating);
    save.fsrsCards[wordObj.id] = {
      ...next.card,
      due: next.card.due.toISOString(),
      last_review: next.card.last_review ? next.card.last_review.toISOString() : new Date().toISOString(),
    };
  } catch {}
}

function buildRunQueue(save, gatesPerRun = 10, strategyInterval = 3) {
  const items = [];
  const usedIds = new Set();
  for (let i = 1; i <= gatesPerRun; i++) {
    const isStrat = i < gatesPerRun && (i % strategyInterval === 0);
    if (isStrat) {
      items.push({ index: i, kind: 'strategy' });
    } else if (save.subject === 'math') {
      const q = generateMathQuestion(save.mathGrade || 'g2');
      items.push({ index: i, kind: 'question', question: q });
    } else {
      const q = selectNextEnglishWord(save, usedIds);
      usedIds.add(q.id);
      items.push({ index: i, kind: 'question', question: q });
    }
  }
  return items;
}
  return { EDITIONS, SEMESTERS, MATH_GRADES, generateStrategyGate, HEROES, ENGLISH_MODES, SPEED_MODES, loadSave, persistSave, getHero, getUnitsForSemester, buildEnglishPool, selectNextEnglishWord, recordEnglishAnswer, buildRunQueue };
})();

// === Module: js/audio.js ===
const __audio = (() => {
  const { WORD_AUDIO_MAP } = __wordAudioMap;
/**
 * 音频与语音子系统（融合 OpenGame SafeAudioKit 防爆音压限 + 小鱼 1,622 词离线真音）
 * - Web Audio DynamicsCompressorNode (-6dB, ratio 12) + maxVoices=12 硬件防削波
 * - Kenney 12 个 CC0 音效 + C5→D5→E5→F5→C6 升调连击钢琴合成
 * - 离线词音 WORD_AUDIO_MAP 正则路径解析（严禁 includes('/') 误判）
 * - 中英语音单声道严格互斥 + 页面隐藏/失焦自动暂停
 */


const SFX_FILES = new Set([
  'click', 'type', 'error', 'reload', 'impact', 'hurt',
  'shield', 'combo', 'support', 'success', 'failure', 'low_health',
]);

const COMBO_FREQS = [523.25, 587.33, 659.25, 698.46]; // C5 D5 E5 F5
const SUNNY_CHORD = [523.25, 659.25, 783.99, 1046.5];

let ctx = null;
let compressor = null;
let masterGain = null;
let sfxGain = null;
let muted = false;
let activeVoices = 0;
const maxVoices = 12;

const sfxBuffers = new Map();
let preloadStarted = false;
let fetchBlocked = false;

let activeWordAudio = null;
let currentSpeakToken = 0;

function ensureCtx() {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      ctx = new AudioCtx();
      compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -6;
      compressor.knee.value = 6;
      compressor.ratio.value = 12;
      compressor.attack.value = 0.003;
      compressor.release.value = 0.12;

      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : 0.78;

      sfxGain = ctx.createGain();
      sfxGain.gain.value = 0.72;

      sfxGain.connect(compressor);
      compressor.connect(masterGain);
      masterGain.connect(ctx.destination);
    } catch {
      return null;
    }
  }
  if (ctx.state === 'suspended' && !document.hidden) {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

function unlockAudio() {
  const c = ensureCtx();
  if (!c) return false;
  if (!preloadStarted) {
    preloadStarted = true;
    preloadSfx().catch(() => {});
  }
  return true;
}

async function preloadSfx() {
  if (fetchBlocked || (typeof location !== 'undefined' && location.protocol === 'file:')) {
    fetchBlocked = true;
    return;
  }
  const c = ensureCtx();
  if (!c) return;
  for (const name of SFX_FILES) {
    try {
      const resp = await fetch(`./assets/sfx/${name}.ogg`);
      if (!resp.ok) continue;
      const arr = await resp.arrayBuffer();
      const buf = await c.decodeAudioData(arr);
      sfxBuffers.set(name, buf);
    } catch {
      fetchBlocked = true;
      break;
    }
  }
}

function setMuted(val) {
  muted = !!val;
  if (masterGain && ctx) {
    masterGain.gain.setTargetAtTime(muted ? 0 : 0.78, ctx.currentTime, 0.02);
  }
  if (muted) {
    stopAllVoice();
  }
  return muted;
}

function isMuted() {
  return muted;
}

function stopAllVoice() {
  currentSpeakToken += 1;
  if (activeWordAudio) {
    try {
      activeWordAudio.pause();
      activeWordAudio.currentTime = 0;
    } catch {}
    activeWordAudio = null;
  }
  if (typeof window !== 'undefined' && window.speechSynthesis) {
    try {
      window.speechSynthesis.cancel();
    } catch {}
  }
}

function playSynthTone(freq, endFreq, duration = 0.12, type = 'triangle', gainVal = 0.16, delaySec = 0) {
  if (muted || document.hidden) return;
  const c = ensureCtx();
  if (!c || !sfxGain || activeVoices >= maxVoices) return;
  activeVoices += 1;
  const t0 = c.currentTime + delaySec;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (endFreq && endFreq !== freq) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + duration);
  }
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(gainVal, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(g);
  g.connect(sfxGain);
  osc.onended = () => {
    activeVoices = Math.max(0, activeVoices - 1);
  };
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

function playSfx(name) {
  if (muted || document.hidden) return;
  const c = ensureCtx();
  if (!c || !sfxGain) return;
  const buf = sfxBuffers.get(name);
  if (buf && activeVoices < maxVoices) {
    activeVoices += 1;
    const src = c.createBufferSource();
    src.buffer = buf;
    const g = c.createGain();
    g.gain.value = 0.55;
    src.connect(g);
    g.connect(sfxGain);
    src.onended = () => {
      activeVoices = Math.max(0, activeVoices - 1);
    };
    src.start();
    return;
  }
  // 合成兜底（确保 file:/// 下同样清脆有质感）
  switch (name) {
    case 'click':
      playSynthTone(540, 720, 0.06, 'triangle', 0.14);
      break;
    case 'combo':
      playSynthTone(660, 1180, 0.14, 'triangle', 0.18);
      break;
    case 'error':
    case 'hurt':
      playSynthTone(240, 110, 0.18, 'sawtooth', 0.14);
      break;
    case 'shield':
      playSynthTone(420, 880, 0.2, 'sine', 0.18);
      break;
    case 'success':
      SUNNY_CHORD.forEach((f, i) => playSynthTone(f, f * 1.02, 0.22, 'triangle', 0.14, i * 0.055));
      break;
    case 'failure':
      playSynthTone(330, 150, 0.3, 'triangle', 0.16);
      break;
    case 'impact':
      playSynthTone(180, 80, 0.09, 'triangle', 0.15);
      break;
    default:
      playSynthTone(520, 660, 0.08, 'sine', 0.13);
  }
}

function playComboScale(streak = 1) {
  if (muted || document.hidden) return;
  const idx = Math.min(COMBO_FREQS.length - 1, Math.max(0, (streak - 1) % 4));
  const f = COMBO_FREQS[idx];
  playSynthTone(f, f * 1.12, 0.14, 'triangle', 0.2);
  if (streak > 0 && streak % 4 === 0) {
    SUNNY_CHORD.forEach((cf, i) => playSynthTone(cf, cf, 0.2, 'sine', 0.12, 0.06 + i * 0.04));
  }
}

function resolveWordAudioUrl(wordText) {
  if (!wordText) return null;
  const clean = String(wordText).trim().toLowerCase();
  const mapped = WORD_AUDIO_MAP[clean] || WORD_AUDIO_MAP[clean.replace(/[?!.,]+$/g, '')];
  if (!mapped) return null;
  if (!/^(?:https?:|data:|blob:|\/|\.?\.\/|assets\/)/i.test(mapped)) {
    return `./assets/audio/${mapped}`;
  }
  return mapped.startsWith('./') || mapped.startsWith('http') || mapped.startsWith('data:')
    ? mapped
    : `./${mapped}`;
}

function speakWord(wordText) {
  if (muted || !wordText || document.hidden) return Promise.resolve(false);
  const token = ++currentSpeakToken;
  if (activeWordAudio) {
    try {
      activeWordAudio.pause();
      activeWordAudio.currentTime = 0;
    } catch {}
    activeWordAudio = null;
  }

  const url = resolveWordAudioUrl(wordText);
  if (url) {
    return new Promise((resolve) => {
      const audio = new Audio(url);
      activeWordAudio = audio;
      audio.volume = 0.92;
      let settled = false;
      const done = (ok) => {
        if (settled) return;
        settled = true;
        if (activeWordAudio === audio) activeWordAudio = null;
        resolve(ok);
      };
      audio.onended = () => done(true);
      audio.onerror = () => {
        if (token !== currentSpeakToken) return done(false);
        speakViaTtsFallback(wordText, 'en-US', token).then(done);
      };
      const p = audio.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          if (token !== currentSpeakToken) return done(false);
          speakViaTtsFallback(wordText, 'en-US', token).then(done);
        });
      }
    });
  }
  return speakViaTtsFallback(wordText, 'en-US', token);
}

function speakViaTtsFallback(text, lang, token) {
  if (muted || typeof window === 'undefined' || !window.speechSynthesis) {
    return Promise.resolve(false);
  }
  return new Promise((resolve) => {
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang;
      u.rate = 0.95;
      u.onend = () => resolve(token === currentSpeakToken);
      u.onerror = () => resolve(false);
      window.speechSynthesis.speak(u);
    } catch {
      resolve(false);
    }
  });
}

function getAudioTelemetry() {
  return {
    muted,
    hasContext: !!ctx,
    contextState: ctx?.state || 'none',
    activeVoices,
    sfxLoaded: sfxBuffers.size,
    wordAudioTotal: Object.keys(WORD_AUDIO_MAP).length,
  };
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopAllVoice();
      if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {});
    } else if (!muted && ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  });
  window.addEventListener('blur', () => {
    stopAllVoice();
  });
}
  return { unlockAudio, setMuted, isMuted, stopAllVoice, playSfx, playComboScale, resolveWordAudioUrl, speakWord, getAudioTelemetry };
})();

// === Module: js/input.js ===
const __input = (() => {
/**
 * 单手滑道 / 点触 / 拖拽 / 键盘统一输入控制器
 * 借鉴 OpenGame arcade-2d/kits/OneHandInput.js，针对 2 车道/3 车道切换优化。
 */

class LaneInputController {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.getLaneCount = typeof options.getLaneCount === 'function' ? options.getLaneCount : () => 3;
    this.getCurrentLane = typeof options.getCurrentLane === 'function' ? options.getCurrentLane : () => 1;
    this.isActive = typeof options.isActive === 'function' ? options.isActive : () => true;
    this.onSetLane = typeof options.onSetLane === 'function' ? options.onSetLane : () => {};
    this.onStepLane = typeof options.onStepLane === 'function' ? options.onStepLane : () => {};
    this.onReplayAudio = typeof options.onReplayAudio === 'function' ? options.onReplayAudio : () => {};
    this.onTogglePause = typeof options.onTogglePause === 'function' ? options.onTogglePause : () => {};
    this.onFirstGesture = typeof options.onFirstGesture === 'function' ? options.onFirstGesture : () => {};

    this.pointerId = null;
    this.downX = 0;
    this.downY = 0;
    this.swiped = false;
    this.hasGesture = false;
    this.swipeThreshold = 26;

    this._onPointerDown = (e) => this._handleDown(e);
    this._onPointerMove = (e) => this._handleMove(e);
    this._onPointerUp = (e) => this._handleUp(e);
    this._onKeyDown = (e) => this._handleKey(e);

    canvas?.addEventListener('pointerdown', this._onPointerDown, { passive: false });
    window.addEventListener('pointermove', this._onPointerMove, { passive: true });
    window.addEventListener('pointerup', this._onPointerUp, { passive: true });
    window.addEventListener('pointercancel', this._onPointerUp, { passive: true });
    window.addEventListener('keydown', this._onKeyDown);
  }

  _markGesture() {
    if (!this.hasGesture) {
      this.hasGesture = true;
    }
    this.onFirstGesture();
  }

  _canvasNormX(clientX) {
    const rect = this.canvas?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return 0.5;
    return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  }

  _handleDown(e) {
    if (e.button !== undefined && e.button !== 0) return;
    this._markGesture();
    if (!this.isActive()) return;
    e.preventDefault();
    if (this.pointerId !== null) return;
    this.pointerId = e.pointerId ?? 1;
    this.downX = e.clientX;
    this.downY = e.clientY;
    this.swiped = false;
  }

  _handleMove(e) {
    if (this.pointerId === null || (e.pointerId ?? 1) !== this.pointerId) return;
    if (!this.isActive()) return;
    const dx = e.clientX - this.downX;
    if (!this.swiped && Math.abs(dx) >= this.swipeThreshold) {
      this.swiped = true;
      this.onStepLane(dx > 0 ? 1 : -1);
      this.downX = e.clientX;
    }
  }

  _handleUp(e) {
    if (this.pointerId === null || (e.pointerId ?? 1) !== this.pointerId) return;
    const dx = e.clientX - this.downX;
    const dy = e.clientY - this.downY;
    const wasSwiped = this.swiped;
    this.pointerId = null;
    this.swiped = false;

    if (!this.isActive() || wasSwiped) return;
    if (Math.hypot(dx, dy) < 22) {
      // 直接点击左/中/右对应区域切道
      const nx = this._canvasNormX(e.clientX);
      const count = Math.max(2, this.getLaneCount());
      const lane = Math.min(count - 1, Math.max(0, Math.floor(nx * count)));
      this.onSetLane(lane);
    }
  }

  _handleKey(e) {
    const tag = e.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    this._markGesture();
    const k = e.key;
    if (k === 'p' || k === 'P' || k === 'Escape') {
      if (this.isActive()) {
        e.preventDefault();
        this.onTogglePause();
      }
      return;
    }
    if (!this.isActive()) return;

    if (k === 'ArrowLeft' || k === 'a' || k === 'A') {
      e.preventDefault();
      this.onStepLane(-1);
    } else if (k === 'ArrowRight' || k === 'd' || k === 'D') {
      e.preventDefault();
      this.onStepLane(1);
    } else if (k === '1' || k === '2' || k === '3') {
      e.preventDefault();
      const idx = Number(k) - 1;
      const count = this.getLaneCount();
      if (idx < count) this.onSetLane(idx);
    } else if (k === ' ') {
      e.preventDefault();
      this.onReplayAudio();
    }
  }

  destroy() {
    this.canvas?.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    window.removeEventListener('pointercancel', this._onPointerUp);
    window.removeEventListener('keydown', this._onKeyDown);
  }
}
  return { LaneInputController };
})();

// === Module: js/engine.js ===
const __engine = (() => {
  const { generateStrategyGate } = __mathCurriculum;
/**
 * 9:16 阳光海滨伪 3D 透视跑酷引擎（融合 sky-runner 纵深赛道 + gate-legion 小队算术门与终点 Boss 对撞）
 * 逻辑坐标：450 × 800；Canvas resize() 严格读取容器真实宽高并受 dpr <= 2 约束。
 */


const LOGICAL_W = 450;
const LOGICAL_H = 800;

const DEFAULT_TUNING = {
  speeds: {
    relaxed: { label: '轻松', zPerSec: 0.25, gateSpacing: 1.18 },
    normal: { label: '标准', zPerSec: 0.34, gateSpacing: 1.05 },
    turbo: { label: '极速', zPerSec: 0.44, gateSpacing: 0.96 },
  },
  gatesPerRun: 10,
  strategyInterval: 3,
  boostDurationSec: 2.4,
  boostSpeedMult: 1.42,
  bossRatio: 0.62,
  squadRenderCap: 40,
  squadMax: 999,
};

const HORIZON_Y = 218;
const ROAD_TOP_HALF = 56;
const ROAD_BOT_HALF = 212;
const PLAYER_Z = 0.89;

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function rand(a, b) { return a + Math.random() * (b - a); }

class GateRushEngine {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.cb = callbacks;
    this.tuning = structuredClone(DEFAULT_TUNING);

    this.sprites = {
      heroes: {},
      boss: [],
      scenic: [],
    };
    this._loadSprites();

    this.rafId = 0;
    this.lastTs = 0;
    this.animTime = 0;

    this.state = {
      phase: 'idle',      // 'idle' | 'running' | 'paused' | 'boss' | 'won' | 'lost'
      subject: 'english',
      heroId: 'fish_captain',
      speedId: 'normal',
      laneCount: 3,
      targetLane: 1,
      visualLane: 1,
      squad: 6,
      shield: 0,
      streak: 0,
      maxStreak: 0,
      score: 0,
      correctCount: 0,
      wrongCount: 0,
      boostTimer: 0,
      shake: 0,
      flash: 0,
      distance: 0,
      gatesCleared: 0,
      totalGates: 10,
      bossHp: 0,
      bossMaxHp: 0,
      bossHitPulse: 0,
      bossCarry: 0,
      bossClock: 0,
      peakTheorySquad: 16,
      isBlindAudio: false,
      activeGate: null,
      upcomingQueue: [],
      wrongLog: [],
    };

    this.particles = [];
    this.floats = [];
    this.rings = [];
    this._lastWidth = 0;
    this._lastHeight = 0;

    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);
    this.resize();
    this._startLoop();
  }

  _loadSprites() {
    const heroes = ['fish_captain', 'bubble_knight', 'spark_cat', 'star_deer'];
    for (const h of heroes) {
      this.sprites.heroes[h] = [];
      for (let i = 1; i <= 4; i++) {
        const im = new Image();
        im.src = `./assets/sprites/heroes/${h}/n-${i}.png`;
        this.sprites.heroes[h].push(im);
      }
    }
    for (let i = 1; i <= 4; i++) {
      const b = new Image();
      b.src = `./assets/sprites/enemies/boss-${i}.png`;
      this.sprites.boss.push(b);
      const s = new Image();
      s.src = `./assets/sprites/props/scenic-${i}.png`;
      this.sprites.scenic.push(s);
    }
  }

  setTuning(data) {
    if (!data || typeof data !== 'object') return;
    this.tuning = {
      ...DEFAULT_TUNING,
      ...data,
      speeds: { ...DEFAULT_TUNING.speeds, ...(data.speeds || {}) },
    };
  }

  resize() {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(rect.width * dpr);
    const h = Math.round(rect.height * dpr);
    if (w !== this._lastWidth || h !== this._lastHeight) {
      this.canvas.width = w;
      this.canvas.height = h;
      this._lastWidth = w;
      this._lastHeight = h;
    }
  }

  _startLoop() {
    const tick = (ts) => {
      const dt = this.lastTs ? Math.min(0.04, (ts - this.lastTs) / 1000) : 0.016;
      this.lastTs = ts;
      this.animTime += dt;
      if (!document.hidden) {
        if (this.state.phase === 'running' || this.state.phase === 'boss') {
          this._update(dt);
        } else {
          this._updateFx(dt);
        }
      }
      this._render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  startRun(cfg) {
    const { subject, hero, speedId, queue, isBlindAudio } = cfg;
    const s = this.state;
    s.phase = 'running';
    s.subject = subject;
    s.heroId = hero.id;
    s.heroObj = hero;
    s.speedId = speedId || 'normal';
    s.squad = hero.startSquad || 6;
    s.shield = hero.startShield || 0;
    s.streak = 0;
    s.maxStreak = 0;
    s.score = 0;
    s.correctCount = 0;
    s.wrongCount = 0;
    s.boostTimer = 0;
    s.shake = 0;
    s.flash = 0;
    s.distance = 0;
    s.gatesCleared = 0;
    s.totalGates = queue.length;
    s.bossHp = 0;
    s.bossMaxHp = 0;
    s.bossCarry = 0;
    s.bossClock = 0;
    s.bossHitPulse = 0;
    s.isBlindAudio = !!isBlindAudio;
    s.upcomingQueue = [...queue];
    s.wrongLog = [];
    s.activeGate = null;
    s.laneCount = 3;
    s.targetLane = 1;
    s.visualLane = 1;
    this.particles = [];
    this.floats = [];
    this.rings = [];

    // 估算满配理论峰值，用来动态锚定终点 Boss 血量（答对 ≥65% 稳过）
    s.peakTheorySquad = Math.round((hero.startSquad + queue.length * 3.5) * 1.6);

    this._spawnNextGate(0.06);
  }

  pause() {
    if (this.state.phase === 'running' || this.state.phase === 'boss') {
      this._prevPhase = this.state.phase;
      this.state.phase = 'paused';
    }
  }

  resume() {
    if (this.state.phase === 'paused') {
      this.state.phase = this._prevPhase || 'running';
    }
  }

  stopToIdle() {
    this.state.phase = 'idle';
    this.state.activeGate = null;
  }

  setLane(lane) {
    const s = this.state;
    if (s.phase !== 'running') return;
    const clamped = clamp(lane, 0, s.laneCount - 1);
    if (clamped !== s.targetLane) {
      s.targetLane = clamped;
      this.cb.onLaneStep?.();
    }
  }

  stepLane(delta) {
    this.setLane(this.state.targetLane + delta);
  }

  _spawnNextGate(startZ = 0.02) {
    const s = this.state;
    if (!s.upcomingQueue.length) {
      s.activeGate = null;
      this._enterBoss();
      return;
    }
    const item = s.upcomingQueue.shift();
    let gate;
    if (item.kind === 'strategy') {
      const strat = generateStrategyGate(s.squad);
      gate = {
        index: item.index,
        isStrategy: true,
        lanes: 2,
        prompt: strat.prompt,
        options: strat.options,
        z: startZ,
        resolved: false,
      };
      s.laneCount = 2;
      s.targetLane = clamp(s.targetLane, 0, 1);
      s.visualLane = clamp(s.visualLane, 0, 1);
    } else {
      gate = {
        index: item.index,
        isStrategy: false,
        lanes: 3,
        question: item.question,
        prompt: item.question.prompt,
        options: item.question.options,
        z: startZ,
        resolved: false,
      };
      const prevLanes = s.laneCount;
      s.laneCount = 3;
      if (prevLanes === 2) {
        s.targetLane = s.targetLane === 0 ? 0 : 2;
      }
      s.targetLane = clamp(s.targetLane, 0, 2);
    }
    s.activeGate = gate;
    this.cb.onGateSpawn?.(gate);
  }

  _enterBoss() {
    const s = this.state;
    s.phase = 'boss';
    s.laneCount = 3;
    s.targetLane = 1;
    // 动态 Boss 血量：既保证答对大多数能爽推 Boss，也避免低分无脑碾压
    const ratio = this.tuning.bossRatio || 0.62;
    s.bossMaxHp = Math.max(8, Math.round(s.peakTheorySquad * ratio));
    s.bossHp = s.bossMaxHp;
    s.bossCarry = 0;
    s.bossClock = 0;
    this.cb.onBossStart?.(s.bossMaxHp);
  }

  _update(dt) {
    const s = this.state;
    this._updateFx(dt);

    // 视觉车道插值
    s.visualLane += (s.targetLane - s.visualLane) * Math.min(1, dt * 15);

    if (s.phase === 'running') {
      const spCfg = this.tuning.speeds[s.speedId] || this.tuning.speeds.normal;
      const heroGrace = s.heroObj?.speedGrace || 1.0;
      const boostMult = s.boostTimer > 0 ? (this.tuning.boostSpeedMult || 1.42) : 1.0;
      if (s.boostTimer > 0) s.boostTimer = Math.max(0, s.boostTimer - dt);

      const zRate = spCfg.zPerSec * heroGrace * boostMult;
      s.distance += zRate * dt * 220;

      if (s.activeGate) {
        s.activeGate.z += zRate * dt;
        if (!s.activeGate.resolved && s.activeGate.z >= PLAYER_Z) {
          this._resolveGate(s.activeGate);
        }
        if (s.activeGate && s.activeGate.z >= 1.06) {
          this._spawnNextGate(0.03);
        }
      }
    } else if (s.phase === 'boss') {
      s.bossClock += dt;
      if (s.bossHitPulse > 0) s.bossHitPulse = Math.max(0, s.bossHitPulse - dt * 5);

      // 冲锋动画：先有 0.6s 起跑冲击，然后快速对撞
      if (s.bossClock > 0.45) {
        const rate = Math.max(s.squad, s.bossHp) / 2.2;
        s.bossCarry += rate * dt;
        const dmg = Math.min(s.squad, s.bossHp, Math.floor(s.bossCarry));
        if (dmg > 0) {
          s.bossCarry -= dmg;
          s.squad -= dmg;
          s.bossHp -= dmg;
          s.bossHitPulse = 1;
          s.shake = Math.max(s.shake, 4);
          this._burst(LOGICAL_W * 0.5, 360, '#FFE066', 5);
          this.cb.onBossClashTick?.();
        }
      }

      if (s.bossHp <= 0) {
        s.phase = 'won';
        s.score += s.squad * 25 + 300;
        this._confetti(LOGICAL_W * 0.5, 320, 70);
        this.cb.onFinish?.(true, this._buildResult());
      } else if (s.squad <= 0) {
        s.phase = 'lost';
        this.cb.onFinish?.(false, this._buildResult());
      }
    }
  }

  _resolveGate(gate) {
    const s = this.state;
    gate.resolved = true;
    s.gatesCleared += 1;
    const lane = clamp(s.targetLane, 0, gate.lanes - 1);
    const chosen = gate.options[lane];
    const gx = this._laneX(lane, gate.lanes, PLAYER_Z);
    const gy = this._zToY(PLAYER_Z) - 42;

    if (gate.isStrategy) {
      const before = s.squad;
      s.squad = clamp(chosen.apply(before), 1, this.tuning.squadMax || 999);
      const gained = s.squad - before;
      s.score += gained * 15;
      s.boostTimer = (this.tuning.boostDurationSec || 2.4) * 0.7 * (s.heroObj?.boostBonus || 1);
      this._burst(gx, gy, '#FFD166', 24);
      this._floatText(gx, gy - 20, `${chosen.label} (+${gained})`, '#FFE066');
      this.cb.onStrategyGate?.(chosen, gained);
      return;
    }

    const q = gate.question;
    if (chosen.isCorrect) {
      s.correctCount += 1;
      s.streak += 1;
      s.maxStreak = Math.max(s.maxStreak, s.streak);
      const heroExtra = s.heroId === 'fish_captain' && s.streak >= 2 ? 1 : 0;
      const add = 3 + Math.min(3, Math.floor(s.streak / 2)) + heroExtra;
      s.squad = clamp(s.squad + add, 1, this.tuning.squadMax || 999);
      const blindMult = s.isBlindAudio ? 1.35 * (s.heroObj?.bountyBonus || 1) : 1;
      s.score += Math.round((100 + s.streak * 20) * blindMult);
      s.boostTimer = (this.tuning.boostDurationSec || 2.4) * (s.heroObj?.boostBonus || 1);
      s.flash = 0.14;
      this._burst(gx, gy, '#4ADE80', 26);
      this.rings.push({ x: gx, y: gy, life: 0.3 });
      this._floatText(gx, gy - 24, `+${add} 队友!`, '#FFF7AE');
      this.cb.onGateAnswer?.(q, true, chosen);
    } else {
      s.wrongCount += 1;
      s.streak = 0;
      s.boostTimer = 0;
      s.shake = 10;
      s.wrongLog.push({
        subject: q.subject,
        prompt: q.prompt,
        chosen: chosen.label,
        answer: q.answer,
        explain: q.explain,
        word: q.word || null,
      });

      if (s.shield > 0) {
        s.shield -= 1;
        this._burst(gx, gy, '#38BDF8', 22);
        this._floatText(gx, gy - 24, '护盾挡住啦!', '#BAE6FD');
      } else {
        const loss = Math.max(1, Math.floor(s.squad * 0.35));
        s.squad = Math.max(1, s.squad - loss);
        this._burst(gx, gy, '#FB7185', 22);
        this._floatText(gx, gy - 24, `-${loss} 队友`, '#FECDD3');
      }
      this.cb.onGateAnswer?.(q, false, chosen);
    }
  }

  forcePassGate(correct = true) {
    const g = this.state.activeGate;
    if (!g || g.resolved) return false;
    if (!g.isStrategy) {
      const targetIdx = g.options.findIndex((o) => o.isCorrect === correct);
      if (targetIdx >= 0) {
        this.state.targetLane = targetIdx;
        this.state.visualLane = targetIdx;
      }
    }
    g.z = PLAYER_Z;
    this._resolveGate(g);
    this._spawnNextGate(0.05);
    return true;
  }

  jumpToBoss() {
    this.state.upcomingQueue = [];
    this.state.activeGate = null;
    this._enterBoss();
  }

  _buildResult() {
    const s = this.state;
    const totalQ = Math.max(1, s.correctCount + s.wrongCount);
    const acc = Math.round((s.correctCount / totalQ) * 100);
    const stars = s.phase === 'won' ? (acc >= 85 ? 3 : acc >= 65 ? 2 : 1) : 0;
    const blindBonus = s.isBlindAudio ? 1.35 * (s.heroObj?.bountyBonus || 1) : 1;
    const coinMult = s.heroObj?.coinBonus || 1;
    const baseCoins = s.correctCount * 4 + (s.phase === 'won' ? 18 : 6);
    const coins = Math.max(4, Math.round(baseCoins * blindBonus * coinMult));
    return {
      won: s.phase === 'won',
      stars,
      accuracy: acc,
      correctCount: s.correctCount,
      wrongCount: s.wrongCount,
      maxStreak: s.maxStreak,
      remainingSquad: s.squad,
      remainingBossHp: s.bossHp,
      score: s.score,
      coins,
      wrongLog: [...s.wrongLog],
    };
  }

  _updateFx(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 320 * dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.floats.length - 1; i >= 0; i--) {
      const f = this.floats[i];
      f.life -= dt;
      f.y -= 52 * dt;
      if (f.life <= 0) this.floats.splice(i, 1);
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      if (r.life <= 0) this.rings.splice(i, 1);
    }
    if (this.state.shake > 0) this.state.shake = Math.max(0, this.state.shake - dt * 28);
    if (this.state.flash > 0) this.state.flash = Math.max(0, this.state.flash - dt);
  }

  _burst(x, y, color, count = 20) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x, y,
        vx: rand(-190, 190),
        vy: rand(-260, 40),
        life: rand(0.45, 0.85),
        size: rand(3, 6),
        color,
      });
    }
    if (this.particles.length > 260) this.particles.splice(0, this.particles.length - 260);
  }

  _confetti(x, y, count = 60) {
    const palette = ['#FFD166', '#06D6A0', '#118AB2', '#EF476F', '#FFFFFF'];
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + rand(-120, 120),
        y: y + rand(-40, 40),
        vx: rand(-240, 240),
        vy: rand(-340, -80),
        life: rand(0.9, 1.6),
        size: rand(4, 8),
        color: palette[i % palette.length],
      });
    }
  }

  _floatText(x, y, text, color) {
    this.floats.push({ x, y, text, color, life: 1.05 });
  }

  _zToY(z) {
    // 透视加速曲线：远密近疏
    return HORIZON_Y + (LOGICAL_H - HORIZON_Y) * (0.14 * z + 0.86 * z * z);
  }

  _roadHalfAt(z) {
    return ROAD_TOP_HALF + (ROAD_BOT_HALF - ROAD_TOP_HALF) * z;
  }

  _laneX(laneIdx, laneCount, z) {
    const half = this._roadHalfAt(z);
    const norm = ((laneIdx + 0.5) / laneCount) * 2 - 1;
    return LOGICAL_W * 0.5 + norm * half * 0.9;
  }

  _render() {
    const ctx = this.ctx;
    if (!ctx) return;
    const cw = this.canvas.width;
    const ch = this.canvas.height;
    if (cw <= 0 || ch <= 0) return;

    ctx.setTransform(cw / LOGICAL_W, 0, 0, ch / LOGICAL_H, 0, 0);
    ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);

    ctx.save();
    if (this.state.shake > 0) {
      ctx.translate(rand(-this.state.shake, this.state.shake), rand(-this.state.shake, this.state.shake));
    }

    this._drawBackdrop(ctx);
    this._drawRoad(ctx);
    this._drawScenicProps(ctx);

    if (this.state.phase === 'running' && this.state.activeGate) {
      this._drawGate(ctx, this.state.activeGate);
    }

    if (this.state.phase === 'boss' || this.state.phase === 'won' || this.state.phase === 'lost') {
      this._drawBossArena(ctx);
    }

    if (this.state.phase !== 'idle') {
      this._drawSquad(ctx);
    } else {
      this._drawIdlePreview(ctx);
    }

    this._drawParticlesAndFloats(ctx);
    ctx.restore();

    if (this.state.flash > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.28, this.state.flash * 1.6);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      ctx.restore();
    }
  }

  _drawBackdrop(ctx) {
    // 晴空海滨渐变
    const sky = ctx.createLinearGradient(0, 0, 0, HORIZON_Y);
    sky.addColorStop(0, '#38BDF8');
    sky.addColorStop(0.65, '#93E4FF');
    sky.addColorStop(1, '#E0F7FA');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, LOGICAL_W, HORIZON_Y + 4);

    // 柔和太阳与白云
    ctx.fillStyle = '#FFF59D';
    ctx.beginPath();
    ctx.arc(385, 62, 26, 0, Math.PI * 2);
    ctx.fill();

    const cloudOffset = (this.animTime * 10) % (LOGICAL_W + 120);
    const drawCloud = (cx, cy, s) => {
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.beginPath();
      ctx.arc(cx, cy, 18 * s, 0, Math.PI * 2);
      ctx.arc(cx + 16 * s, cy - 6 * s, 22 * s, 0, Math.PI * 2);
      ctx.arc(cx + 34 * s, cy, 16 * s, 0, Math.PI * 2);
      ctx.fill();
    };
    drawCloud((cloudOffset - 60) % (LOGICAL_W + 80), 92, 0.9);
    drawCloud(((cloudOffset + 210) % (LOGICAL_W + 100)) - 40, 128, 0.72);

    // 碧海条带与海岛山丘
    ctx.fillStyle = '#0EA5E9';
    ctx.fillRect(0, HORIZON_Y - 26, LOGICAL_W, 28);
    ctx.fillStyle = '#34D399';
    ctx.beginPath();
    ctx.moveTo(0, HORIZON_Y);
    ctx.quadraticCurveTo(80, HORIZON_Y - 26, 175, HORIZON_Y);
    ctx.quadraticCurveTo(320, HORIZON_Y - 30, 450, HORIZON_Y);
    ctx.lineTo(450, HORIZON_Y + 6);
    ctx.lineTo(0, HORIZON_Y + 6);
    ctx.fill();

    // 两侧青绿草地
    const grass = ctx.createLinearGradient(0, HORIZON_Y, 0, LOGICAL_H);
    grass.addColorStop(0, '#6EE7B7');
    grass.addColorStop(0.4, '#34D399');
    grass.addColorStop(1, '#10B981');
    ctx.fillStyle = grass;
    ctx.fillRect(0, HORIZON_Y, LOGICAL_W, LOGICAL_H - HORIZON_Y);
  }

  _drawRoad(ctx) {
    // 暖奶油金海滨木板/跑道
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.moveTo(LOGICAL_W * 0.5 - ROAD_TOP_HALF - 8, HORIZON_Y);
    ctx.lineTo(LOGICAL_W * 0.5 + ROAD_TOP_HALF + 8, HORIZON_Y);
    ctx.lineTo(LOGICAL_W * 0.5 + ROAD_BOT_HALF + 16, LOGICAL_H);
    ctx.lineTo(LOGICAL_W * 0.5 - ROAD_BOT_HALF - 16, LOGICAL_H);
    ctx.closePath();
    ctx.fill();

    const roadGrad = ctx.createLinearGradient(0, HORIZON_Y, 0, LOGICAL_H);
    roadGrad.addColorStop(0, '#FEF3C7');
    roadGrad.addColorStop(0.5, '#FDE68A');
    roadGrad.addColorStop(1, '#FCD34D');
    ctx.fillStyle = roadGrad;
    ctx.beginPath();
    ctx.moveTo(LOGICAL_W * 0.5 - ROAD_TOP_HALF, HORIZON_Y);
    ctx.lineTo(LOGICAL_W * 0.5 + ROAD_TOP_HALF, HORIZON_Y);
    ctx.lineTo(LOGICAL_W * 0.5 + ROAD_BOT_HALF, LOGICAL_H);
    ctx.lineTo(LOGICAL_W * 0.5 - ROAD_BOT_HALF, LOGICAL_H);
    ctx.closePath();
    ctx.fill();

    // 滚动横线表现前进速度感
    const scrollPhase = (this.state.distance * 0.008) % 1;
    for (let i = 0; i < 12; i++) {
      const z = (i / 12 + scrollPhase) % 1;
      const y = this._zToY(z);
      const half = this._roadHalfAt(z);
      ctx.fillStyle = 'rgba(217, 119, 6, 0.22)';
      ctx.fillRect(LOGICAL_W * 0.5 - half, y, half * 2, 1.5 + z * 2.5);
    }

    // 车道虚线（3 车道绘 2 条分隔线，2 车道绘 1 条中线）
    const lanes = this.state.laneCount || 3;
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 3;
    ctx.setLineDash([16, 14]);
    ctx.lineDashOffset = -(this.state.distance * 1.4);
    for (let i = 1; i < lanes; i++) {
      const norm = (i / lanes) * 2 - 1;
      ctx.beginPath();
      ctx.moveTo(LOGICAL_W * 0.5 + norm * ROAD_TOP_HALF * 0.9, HORIZON_Y);
      ctx.lineTo(LOGICAL_W * 0.5 + norm * ROAD_BOT_HALF * 0.9, LOGICAL_H);
      ctx.stroke();
    }
    ctx.restore();

    // 玩家所在车道高亮提示光带
    if (this.state.phase === 'running') {
      const topL = LOGICAL_W * 0.5 + (((this.state.visualLane) / lanes) * 2 - 1) * ROAD_TOP_HALF * 0.9;
      const topR = LOGICAL_W * 0.5 + (((this.state.visualLane + 1) / lanes) * 2 - 1) * ROAD_TOP_HALF * 0.9;
      const botL = LOGICAL_W * 0.5 + (((this.state.visualLane) / lanes) * 2 - 1) * ROAD_BOT_HALF * 0.9;
      const botR = LOGICAL_W * 0.5 + (((this.state.visualLane + 1) / lanes) * 2 - 1) * ROAD_BOT_HALF * 0.9;
      ctx.fillStyle = 'rgba(14, 165, 233, 0.16)';
      ctx.beginPath();
      ctx.moveTo(topL, HORIZON_Y);
      ctx.lineTo(topR, HORIZON_Y);
      ctx.lineTo(botR, LOGICAL_H);
      ctx.lineTo(botL, LOGICAL_H);
      ctx.closePath();
      ctx.fill();
    }

    // 氮气加速两侧风线
    if (this.state.boostTimer > 0) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.85)';
      for (let i = 0; i < 8; i++) {
        const yy = (i * 110 + this.animTime * 900) % LOGICAL_H;
        const xx = i % 2 === 0 ? 16 : LOGICAL_W - 22;
        ctx.fillRect(xx, yy, 5, 42);
      }
    }
  }

  _drawScenicProps(ctx) {
    const scroll = (this.state.distance * 0.004) % 1;
    for (let i = 0; i < 5; i++) {
      const z = (i / 5 + scroll) % 1;
      if (z < 0.04) continue;
      const y = this._zToY(z);
      const half = this._roadHalfAt(z);
      const size = 24 + z * 58;
      const imL = this.sprites.scenic[i % this.sprites.scenic.length];
      const imR = this.sprites.scenic[(i + 1) % this.sprites.scenic.length];
      if (imL?.complete && imL.naturalWidth) {
        ctx.drawImage(imL, LOGICAL_W * 0.5 - half - size * 1.05, y - size * 0.9, size, size);
      }
      if (imR?.complete && imR.naturalWidth) {
        ctx.drawImage(imR, LOGICAL_W * 0.5 + half + size * 0.05, y - size * 0.9, size, size);
      }
    }
  }

  _drawGate(ctx, gate) {
    const z = clamp(gate.z, 0.02, 1.05);
    const y = this._zToY(z);
    const scale = 0.25 + z * 0.92;
    const gateH = 88 * scale;
    const totalRoadW = this._roadHalfAt(z) * 1.85;
    const laneW = (totalRoadW / gate.lanes) - 6 * scale;

    for (let i = 0; i < gate.lanes; i++) {
      const opt = gate.options[i];
      const cx = this._laneX(i, gate.lanes, z);
      const x = cx - laneW * 0.5;
      const topY = y - gateH;
      const isSelected = i === this.state.targetLane;

      // 策略门区分蓝紫与橙金；知识门统一鲜亮天空青/果冻蓝（绝不通过颜色泄题！）
      let bodyColor = '#0EA5E9';
      let borderColor = '#0369A1';
      let topCap = '#38BDF8';
      if (gate.isStrategy) {
        const isMult = opt.label.includes('×');
        bodyColor = isMult ? '#8B5CF6' : '#F97316';
        borderColor = isMult ? '#5B21B6' : '#C2410C';
        topCap = isMult ? '#A78BFA' : '#FB923C';
      } else if (isSelected) {
        bodyColor = '#0284C7';
        borderColor = '#FEF08A';
        topCap = '#7DD3FC';
      }

      ctx.save();
      // 门柱阴影与圆角框
      ctx.fillStyle = borderColor;
      this._roundRect(ctx, x - 3, topY - 3, laneW + 6, gateH + 6, 12 * scale);
      ctx.fill();

      ctx.fillStyle = bodyColor;
      this._roundRect(ctx, x, topY, laneW, gateH, 10 * scale);
      ctx.fill();

      ctx.fillStyle = topCap;
      this._roundRect(ctx, x + 3, topY + 3, Math.max(4, laneW - 6), Math.max(4, 14 * scale), 6 * scale);
      ctx.fill();

      // 门内大字自适应缩放与折行
      if (z > 0.14) {
        this._drawFittedGateText(ctx, opt.label, cx, topY + gateH * 0.56, laneW * 0.86, gateH * 0.65, scale);
      }

      // 选中轨道下方发光小箭头指示
      if (isSelected && z > 0.25) {
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(cx, y + 6 * scale, 5 * scale, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  _drawFittedGateText(ctx, rawText, cx, cy, maxW, maxH, scale) {
    const text = String(rawText || '');
    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#0F172A';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    let fontSize = Math.round(25 * scale);
    ctx.font = `900 ${fontSize}px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif`;

    if (ctx.measureText(text).width <= maxW) {
      ctx.lineWidth = Math.max(2, fontSize * 0.16);
      ctx.strokeText(text, cx, cy);
      ctx.fillText(text, cx, cy);
      ctx.restore();
      return;
    }

    // 尝试按空格/长度折成两行
    let lines = [text];
    if (text.includes(' ')) {
      const parts = text.split(' ');
      const mid = Math.ceil(parts.length / 2);
      lines = [parts.slice(0, mid).join(' '), parts.slice(mid).join(' ')];
    } else if (text.length >= 6) {
      const mid = Math.ceil(text.length / 2);
      lines = [text.slice(0, mid), text.slice(mid)];
    }

    fontSize = Math.round(20 * scale);
    while (fontSize > 9) {
      ctx.font = `900 ${fontSize}px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif`;
      const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
      if (widest <= maxW && lines.length * fontSize * 1.15 <= maxH) break;
      fontSize -= 1;
    }

    ctx.lineWidth = Math.max(2, fontSize * 0.16);
    const lineH = fontSize * 1.15;
    const startY = cy - ((lines.length - 1) * lineH) * 0.5;
    lines.forEach((line, idx) => {
      const ly = startY + idx * lineH;
      ctx.strokeText(line, cx, ly);
      ctx.fillText(line, cx, ly);
    });
    ctx.restore();
  }

  _drawBossArena(ctx) {
    const s = this.state;
    const bx = LOGICAL_W * 0.5;
    const by = 344 + (s.bossHitPulse * -6);
    const frameIdx = Math.floor(this.animTime * 5) % 4;
    const bossImg = this.sprites.boss[frameIdx];

    // 终点横幅放在天际线以上，与 Boss 血条彻底错开零重叠
    ctx.save();
    ctx.fillStyle = '#EF4444';
    this._roundRect(ctx, 85, 174, 280, 30, 12);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('终点守护兽 · 全军冲锋！', bx, 189);

    // Boss 影子与贴图
    ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.beginPath();
    ctx.ellipse(bx, by + 68, 72, 20, 0, 0, Math.PI * 2);
    ctx.fill();

    if (s.bossHp > 0 || s.phase !== 'won') {
      if (bossImg?.complete && bossImg.naturalWidth) {
        const size = 158 + Math.sin(this.animTime * 4) * 4;
        ctx.drawImage(bossImg, bx - size * 0.5, by - size * 0.5, size, size);
      } else {
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.arc(bx, by, 54, 0, Math.PI * 2);
        ctx.fill();
      }
      // Boss 血条与数值
      const ratio = s.bossMaxHp > 0 ? clamp(s.bossHp / s.bossMaxHp, 0, 1) : 0;
      ctx.fillStyle = '#1E293B';
      this._roundRect(ctx, bx - 78, by - 96, 156, 22, 11);
      ctx.fill();
      ctx.fillStyle = '#F43F5E';
      if (ratio > 0) {
        this._roundRect(ctx, bx - 75, by - 93, Math.max(8, 150 * ratio), 16, 8);
        ctx.fill();
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 12px system-ui, sans-serif';
      ctx.fillText(`HP ${s.bossHp} / ${s.bossMaxHp}`, bx, by - 85);
    }
    ctx.restore();
  }

  _drawSquad(ctx) {
    const s = this.state;
    const isBoss = s.phase === 'boss' || s.phase === 'won' || s.phase === 'lost';
    const cx = isBoss
      ? LOGICAL_W * 0.5
      : LOGICAL_W * 0.5 + (((s.visualLane + 0.5) / (s.laneCount || 3)) * 2 - 1) * this._roadHalfAt(PLAYER_Z) * 0.9;
    const cy = isBoss ? 500 - Math.min(80, s.bossClock * 38) : this._zToY(PLAYER_Z) - 10;

    const frames = this.sprites.heroes[s.heroId] || this.sprites.heroes.fish_captain;
    const fIdx = Math.floor(this.animTime * 10) % 4;
    const leadImg = frames?.[fIdx];

    // 小队跟随队员（黄金角紧密阵列，最多渲染 squadRenderCap 个）
    const cap = Math.min(s.squad, this.tuning.squadRenderCap || 40);
    for (let i = cap - 1; i >= 1; i--) {
      const ang = i * 2.399963;
      const rad = Math.sqrt(i) * 14.5;
      const fx = clamp(cx + Math.cos(ang) * rad, 48, LOGICAL_W - 48);
      const fy = cy + 18 + Math.sin(ang) * rad * 0.52;
      const bounce = Math.abs(Math.sin(this.animTime * 11 + i)) * 5;
      const sz = 36;
      const fImg = frames?.[(fIdx + i) % 4];
      ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
      ctx.beginPath();
      ctx.ellipse(fx, fy + 8, 12, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      if (fImg?.complete && fImg.naturalWidth) {
        ctx.drawImage(fImg, fx - sz * 0.5, fy - sz * 0.85 - bounce, sz, sz);
      } else {
        ctx.fillStyle = s.heroObj?.accent || '#0EA5E9';
        ctx.beginPath();
        ctx.arc(fx, fy - 12 - bounce, 10, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 领队主角色（切道轻微倾角 + 护盾光环）
    const tilt = clamp((s.targetLane - s.visualLane) * 0.24, -0.25, 0.25);
    const bounceLead = Math.abs(Math.sin(this.animTime * 11)) * 6;
    ctx.save();
    ctx.translate(cx, cy - bounceLead);
    ctx.rotate(tilt);

    if (s.shield > 0) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.9)';
      ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -24, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (leadImg?.complete && leadImg.naturalWidth) {
      ctx.drawImage(leadImg, -30, -58, 60, 60);
    } else {
      ctx.fillStyle = '#0284C7';
      ctx.beginPath();
      ctx.arc(0, -24, 20, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 头顶人数铭牌
    ctx.save();
    const tagW = 68;
    const tagY = cy - 76;
    ctx.fillStyle = '#0F172A';
    this._roundRect(ctx, cx - tagW * 0.5, tagY, tagW, 24, 12);
    ctx.fill();
    ctx.fillStyle = '#FDE047';
    ctx.font = '900 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`×${s.squad}`, cx, tagY + 12);
    ctx.restore();
  }

  _drawIdlePreview(ctx) {
    // 大厅背后的动态待机画面
    const frames = this.sprites.heroes[this.state.heroId] || this.sprites.heroes.fish_captain;
    const fImg = frames?.[Math.floor(this.animTime * 8) % 4];
    const cx = LOGICAL_W * 0.5 + Math.sin(this.animTime * 1.4) * 60;
    const cy = this._zToY(PLAYER_Z) - 10 - Math.abs(Math.sin(this.animTime * 9)) * 6;
    if (fImg?.complete && fImg.naturalWidth) {
      ctx.drawImage(fImg, cx - 34, cy - 64, 68, 68);
    }
  }

  _drawParticlesAndFloats(ctx) {
    for (const r of this.rings) {
      ctx.save();
      ctx.globalAlpha = clamp(r.life / 0.3, 0, 1);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(r.x, r.y, 16 + (1 - r.life / 0.3) * 48, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    for (const p of this.particles) {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(1.5, p.size * p.life), 0, Math.PI * 2);
      ctx.fill();
    }
    for (const f of this.floats) {
      ctx.save();
      ctx.globalAlpha = clamp(f.life * 1.4, 0, 1);
      ctx.font = '900 22px "PingFang SC", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 4;
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }
  }

  _roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  destroy() {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this._onResize);
  }
}
  return { LOGICAL_W, LOGICAL_H, GateRushEngine };
})();

// === Module: js/app.js ===
const __app = (() => {
  const { EDITIONS, SEMESTERS, MATH_GRADES, HEROES, ENGLISH_MODES, SPEED_MODES, loadSave, persistSave, getHero, getUnitsForSemester, buildRunQueue, recordEnglishAnswer } = __eduCore;
  const { unlockAudio, setMuted, isMuted, stopAllVoice, playSfx, playComboScale, speakWord, resolveWordAudioUrl, getAudioTelemetry } = __audio;
  const { LaneInputController } = __input;
  const { GateRushEngine } = __engine;
/**
 * 《小鱼极速冲刺 · Fish Gate Rush》主编排控制器 (app.js)
 * - 串联双科教学内核 (edu_core)、9:16 跑酷引擎 (engine)、防爆音音频 (audio)、单手输入 (input)
 * - 提供大厅备战、实战顶部 HUD 与 1.1s 温和轻纠错条、结算错题复盘、15 分钟护眼提醒
 * - 暴露 window.__xiaoyuDebug 供 Playwright 自动化门禁与四画像压测调用
 */





const $ = (id) => document.getElementById(id);

let save = loadSave();
let engine = null;
let inputCtrl = null;
let correctionTimer = null;
let eyeTickTimer = null;
let eyeBannerShownThisSession = false;

const BUILTIN_TUNING = {
  speeds: {
    relaxed: { label: '轻松', desc: '适合 1–2 年级 · 慢速宽间距', zPerSec: 0.25, gateSpacing: 1.18 },
    normal: { label: '标准', desc: '推荐节奏 · 顺畅心算反应', zPerSec: 0.34, gateSpacing: 1.05 },
    turbo: { label: '极速', desc: '高年级挑战 · 极速风驰电掣', zPerSec: 0.44, gateSpacing: 0.96 },
  },
  gatesPerRun: 10,
  strategyInterval: 3,
  boostDurationSec: 2.4,
  boostSpeedMult: 1.42,
  bossRatio: 0.62,
  squadRenderCap: 40,
  squadMax: 999,
  eyeGuardMinutes: 15,
};

async function loadOptionalTuning() {
  if (typeof location !== 'undefined' && location.protocol === 'file:') {
    return BUILTIN_TUNING;
  }
  try {
    const resp = await fetch('./data/tuning.json');
    if (resp.ok) return await resp.json();
  } catch {}
  return BUILTIN_TUNING;
}

function getHeroAvatarUrl(heroId) {
  return `./assets/sprites/heroes/${heroId}/portrait.png`;
}

function renderLobby() {
  const isEng = save.subject === 'english';
  $('tabSubjEnglish').classList.toggle('active', isEng);
  $('tabSubjMath').classList.toggle('active', !isEng);

  $('panelEnglishCfg').classList.toggle('hidden', !isEng);
  $('panelMathCfg').classList.toggle('hidden', isEng);

  // 英语教材切换
  $('btnEdPep').classList.toggle('active', save.edition === 'pep');
  $('btnEdJoinIn').classList.toggle('active', save.edition === 'joinin');

  // 学期下拉
  const semSel = $('selSemester');
  semSel.innerHTML = SEMESTERS.map(
    (s) => `<option value="${s.id}" ${s.id === save.semester ? 'selected' : ''}>${s.label}</option>`
  ).join('');

  // 单元下拉
  const units = getUnitsForSemester(save.edition, save.semester);
  if (!units.some((u) => u.id === save.unitId) && units[0]) {
    save.unitId = units[0].id;
  }
  const unitSel = $('selUnit');
  const wrongCount = (save.wrongWords?.[save.edition] || []).length;
  unitSel.innerHTML = [
    ...units.map((u) => {
      const label = [u.unitLabel, u.title].filter(Boolean).join(' · ') || u.id;
      return `<option value="${u.id}" ${u.id === save.unitId ? 'selected' : ''}>${label} (${u.words.length}词)</option>`;
    }),
  ].join('');
  unitSel.disabled = save.engScope !== 'unit';

  $('scopeUnit').classList.toggle('active', save.engScope === 'unit');
  $('scopeSem').classList.toggle('active', save.engScope === 'semester');
  $('scopeWrong').classList.toggle('active', save.engScope === 'wrong');
  $('wrongBadge').textContent = wrongCount > 0 ? `(${wrongCount})` : '';
  $('scopeWrong').disabled = wrongCount < 3;
  if (save.engScope === 'wrong' && wrongCount < 3) {
    save.engScope = 'unit';
    $('scopeUnit').classList.add('active');
    $('scopeWrong').classList.remove('active');
    unitSel.disabled = false;
  }

  // 英语模式
  $('engModeRow').innerHTML = ENGLISH_MODES.map(
    (m) => `<button type="button" class="chip-btn ${save.engMode === m.id ? 'active' : ''}" data-eng-mode="${m.id}">${m.label}</button>`
  ).join('');

  // 数学年级
  $('mathGradeGrid').innerHTML = MATH_GRADES.map(
    (g) => `<button type="button" class="grade-btn ${save.mathGrade === g.id ? 'active' : ''}" data-math-grade="${g.id}"><strong>${g.short}</strong><span>${g.desc}</span></button>`
  ).join('');

  // 跑速
  $('speedRow').innerHTML = SPEED_MODES.map(
    (sp) => `<button type="button" class="chip-btn ${save.speed === sp.id ? 'active' : ''}" data-speed="${sp.id}">${sp.label}</button>`
  ).join('');

  // 干员列表（舞台 + 右侧栏同步）
  const heroHtml = HEROES.map((h) => {
    const unlocked = save.unlockedHeroes.includes(h.id);
    const selected = save.heroId === h.id;
    const badge = unlocked ? (selected ? '出战中' : '已拥有') : `⭐${h.price}`;
    return `
      <button type="button" class="hero-card ${selected ? 'active' : ''} ${unlocked ? '' : 'locked'}" data-hero="${h.id}">
        <img src="${getHeroAvatarUrl(h.id)}" alt="${h.name}" class="hero-thumb">
        <div class="hero-meta">
          <div class="hero-name">${h.name} <span class="hero-tag">${badge}</span></div>
          <div class="hero-skill">${h.tag}</div>
        </div>
      </button>`;
  }).join('');
  $('heroGridLobby').innerHTML = heroHtml;

  const sideHeroes = $('sideHeroList');
  if (sideHeroes) sideHeroes.innerHTML = heroHtml;

  // 顶栏星币 & 侧栏信息同步
  $('lobbyStars').textContent = save.stars;
  $('lobbyBest').textContent = save.bestScore;
  if ($('sideStars')) $('sideStars').textContent = save.stars;
  if ($('sideRuns')) $('sideRuns').textContent = save.totalRuns;
  if ($('sideMins')) $('sideMins').textContent = Math.floor((save.playSecondsToday || 0) / 60);

  if (engine) {
    engine.state.heroId = save.heroId;
    engine.state.heroObj = getHero(save.heroId);
  }
}

function showOverlay(name) {
  // 'lobby' | 'playing' | 'paused' | 'result'
  $('overlayLobby').classList.toggle('hidden', name !== 'lobby');
  $('overlayPause').classList.toggle('hidden', name !== 'paused');
  $('overlayResult').classList.toggle('hidden', name !== 'result');
  $('hudTop').classList.toggle('hidden', name !== 'playing' && name !== 'paused');
  $('questionDock').classList.toggle('hidden', name !== 'playing');
}

function updatePlayingHud() {
  if (!engine) return;
  const s = engine.state;
  $('hudSquad').textContent = s.squad;
  $('hudStreak').textContent = s.streak > 1 ? `🔥×${s.streak}` : '稳步';
  $('hudShield').textContent = s.shield > 0 ? `🛡️${s.shield}` : '';
  $('hudShield').classList.toggle('hidden', s.shield <= 0);

  const curIdx = s.phase === 'boss' ? s.totalGates : Math.min(s.totalGates, s.gatesCleared + 1);
  $('hudProgress').textContent = s.phase === 'boss' ? 'Boss 决战' : `${curIdx}/${s.totalGates}`;

  if ($('sideLiveSquad')) $('sideLiveSquad').textContent = s.squad;
  if ($('sideLiveScore')) $('sideLiveScore').textContent = s.score;
  if ($('sideLiveAcc')) {
    const t = s.correctCount + s.wrongCount;
    $('sideLiveAcc').textContent = t > 0 ? `${Math.round((s.correctCount / t) * 100)}%` : '—';
  }
}

function updateQuestionBanner(gate) {
  const dock = $('questionDock');
  const promptEl = $('questionPrompt');
  const subEl = $('questionSub');
  const audioBtn = $('btnReplayWord');

  if (!gate) {
    promptEl.textContent = '全员冲锋！撞碎终点大墨水怪！';
    subEl.textContent = '自动冲刺对撞中';
    audioBtn.classList.add('hidden');
    dock.classList.remove('strategy');
    return;
  }

  if (gate.isStrategy) {
    dock.classList.add('strategy');
    promptEl.textContent = gate.prompt;
    subEl.textContent = '快速心算对比左右两门增益';
    audioBtn.classList.add('hidden');
    return;
  }

  dock.classList.remove('strategy');
  const q = gate.question;
  if (q.subject === 'english') {
    const isBlind = q.mode === 'listen_en';
    promptEl.textContent = isBlind ? '🎧 听音辨词 · 切道撞门' : q.prompt;
    subEl.textContent = isBlind ? '盲听 +35% 星币 · 点右方喇叭或按 Space 重听' : '左右滑动或点赛道切道（可按 🔊 听美音）';
    audioBtn.classList.remove('hidden');
    if (isBlind) {
      speakWord(q.word.en);
    }
  } else {
    promptEl.textContent = q.prompt;
    subEl.textContent = '心算口算 · 撞穿正确得数光门';
    audioBtn.classList.add('hidden');
  }
}

function showGentleCorrection(text) {
  const bar = $('correctionBar');
  bar.textContent = `💡 正解：${text}`;
  bar.classList.remove('hidden');
  if (correctionTimer) clearTimeout(correctionTimer);
  correctionTimer = setTimeout(() => {
    bar.classList.add('hidden');
  }, 1150);
}

function pushSideWrongItem(item) {
  const list = $('sideWrongStream');
  if (!list) return;
  if (list.dataset.empty === '1') {
    list.innerHTML = '';
    list.dataset.empty = '0';
  }
  const li = document.createElement('div');
  li.className = 'side-wrong-item';
  li.innerHTML = `<span>${item.prompt}</span><strong>${item.answer}</strong>`;
  list.prepend(li);
}

function startGame() {
  unlockAudio();
  stopAllVoice();
  playSfx('click');

  const gatesPerRun = engine.tuning.gatesPerRun || 10;
  const strategyInterval = engine.tuning.strategyInterval || 3;
  const queue = buildRunQueue(save, gatesPerRun, strategyInterval);
  const hero = getHero(save.heroId);

  const sideList = $('sideWrongStream');
  if (sideList) {
    sideList.innerHTML = '<div class="muted-empty">本局暂未错题，继续保持！</div>';
    sideList.dataset.empty = '1';
  }
  $('correctionBar').classList.add('hidden');

  showOverlay('playing');
  engine.startRun({
    subject: save.subject,
    hero,
    speedId: save.speed,
    queue,
    isBlindAudio: save.subject === 'english' && save.engMode === 'listen_en',
  });
  updatePlayingHud();
  updateQuestionBanner(engine.state.activeGate);
}

function renderResult(won, res) {
  save.totalRuns += 1;
  save.stars += res.coins;
  save.bestScore = Math.max(save.bestScore, res.score);
  persistSave(save);

  $('resBadge').textContent = won ? '🏆 冲锋大捷！' : '💪 战术撤退 · 经验已保存';
  $('resStars').textContent = won ? '★'.repeat(res.stars) + '☆'.repeat(3 - res.stars) : '☆☆☆';
  $('resScore').textContent = res.score;
  $('resAcc').textContent = `${res.accuracy}%`;
  $('resCoins').textContent = `+${res.coins}`;
  $('resSquad').textContent = res.remainingSquad;

  const wrongBox = $('resWrongList');
  if (!res.wrongLog.length) {
    wrongBox.innerHTML = '<div class="res-perfect">🎉 本局全对无错题，小鱼小队满分通关！</div>';
  } else {
    wrongBox.innerHTML = res.wrongLog.map((item, idx) => {
      const btn = item.word
        ? `<button type="button" class="mini-audio-btn" data-speak="${item.word.en}">🔊</button>`
        : '';
      return `
        <div class="res-wrong-row">
          <div class="res-wrong-main">
            <span class="res-wrong-q">${idx + 1}. ${item.prompt}</span>
            <span class="res-wrong-ans">正解：<b>${item.answer}</b>（误选：${item.chosen}）</span>
          </div>
          ${btn}
        </div>`;
    }).join('');
  }

  const wrongEngCount = (save.wrongWords?.[save.edition] || []).length;
  $('btnRetryWrong').classList.toggle('hidden', save.subject !== 'english' || wrongEngCount < 3);

  showOverlay('result');
  renderLobby();
}

function bindEvents() {
  $('tabSubjEnglish').addEventListener('click', () => {
    unlockAudio();
    playSfx('click');
    save.subject = 'english';
    persistSave(save);
    renderLobby();
  });
  $('tabSubjMath').addEventListener('click', () => {
    unlockAudio();
    playSfx('click');
    save.subject = 'math';
    persistSave(save);
    renderLobby();
  });

  $('btnEdPep').addEventListener('click', () => {
    unlockAudio();
    playSfx('click');
    save.edition = 'pep';
    persistSave(save);
    renderLobby();
  });
  $('btnEdJoinIn').addEventListener('click', () => {
    unlockAudio();
    playSfx('click');
    save.edition = 'joinin';
    persistSave(save);
    renderLobby();
  });

  $('selSemester').addEventListener('change', (e) => {
    save.semester = e.target.value;
    const units = getUnitsForSemester(save.edition, save.semester);
    if (units[0]) save.unitId = units[0].id;
    persistSave(save);
    renderLobby();
  });
  $('selUnit').addEventListener('change', (e) => {
    save.unitId = e.target.value;
    persistSave(save);
    renderLobby();
  });

  $('scopeUnit').addEventListener('click', () => { save.engScope = 'unit'; persistSave(save); renderLobby(); });
  $('scopeSem').addEventListener('click', () => { save.engScope = 'semester'; persistSave(save); renderLobby(); });
  $('scopeWrong').addEventListener('click', () => { save.engScope = 'wrong'; persistSave(save); renderLobby(); });

  $('engModeRow').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-eng-mode]');
    if (!btn) return;
    unlockAudio();
    playSfx('click');
    save.engMode = btn.dataset.engMode;
    persistSave(save);
    renderLobby();
  });

  $('mathGradeGrid').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-math-grade]');
    if (!btn) return;
    unlockAudio();
    playSfx('click');
    save.mathGrade = btn.dataset.mathGrade;
    persistSave(save);
    renderLobby();
  });

  $('speedRow').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-speed]');
    if (!btn) return;
    unlockAudio();
    playSfx('click');
    save.speed = btn.dataset.speed;
    persistSave(save);
    renderLobby();
  });

  const handleHeroClick = (e) => {
    const card = e.target.closest('[data-hero]');
    if (!card) return;
    unlockAudio();
    const id = card.dataset.hero;
    const hero = getHero(id);
    if (save.unlockedHeroes.includes(id)) {
      playSfx('click');
      save.heroId = id;
      persistSave(save);
      renderLobby();
    } else if (save.stars >= hero.price) {
      playSfx('success');
      save.stars -= hero.price;
      save.unlockedHeroes.push(id);
      save.heroId = id;
      persistSave(save);
      renderLobby();
    } else {
      playSfx('error');
    }
  };
  $('heroGridLobby').addEventListener('click', handleHeroClick);
  $('sideHeroList')?.addEventListener('click', handleHeroClick);

  $('btnStartRun').addEventListener('click', startGame);

  $('btnReplayWord').addEventListener('click', () => {
    unlockAudio();
    const q = engine?.state.activeGate?.question;
    if (q?.word) speakWord(q.word.en);
  });

  $('btnMuteToggle').addEventListener('click', () => {
    unlockAudio();
    const m = setMuted(!isMuted());
    $('btnMuteToggle').textContent = m ? '🔇' : '🔊';
  });

  $('btnPauseToggle').addEventListener('click', () => {
    if (!engine) return;
    if (engine.state.phase === 'running' || engine.state.phase === 'boss') {
      engine.pause();
      stopAllVoice();
      showOverlay('paused');
    }
  });

  $('btnResume').addEventListener('click', () => {
    engine?.resume();
    showOverlay('playing');
  });
  $('btnRestartRun').addEventListener('click', startGame);
  $('btnBackLobby').addEventListener('click', () => {
    stopAllVoice();
    engine?.stopToIdle();
    showOverlay('lobby');
  });

  $('btnPlayAgain').addEventListener('click', startGame);
  $('btnRetryWrong').addEventListener('click', () => {
    save.subject = 'english';
    save.engScope = 'wrong';
    persistSave(save);
    startGame();
  });
  $('btnResultLobby').addEventListener('click', () => {
    stopAllVoice();
    engine?.stopToIdle();
    showOverlay('lobby');
  });

  $('resWrongList').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-speak]');
    if (!btn) return;
    unlockAudio();
    speakWord(btn.dataset.speak);
  });

  $('btnEyeGuardClose')?.addEventListener('click', () => {
    $('eyeGuardToast').classList.add('hidden');
  });
}

function setupEyeGuard() {
  eyeTickTimer = setInterval(() => {
    if (document.hidden || !engine) return;
    if (engine.state.phase === 'running' || engine.state.phase === 'boss') {
      save.playSecondsToday = (save.playSecondsToday || 0) + 5;
      persistSave(save);
      if ($('sideMins')) $('sideMins').textContent = Math.floor(save.playSecondsToday / 60);
      const limitSec = (engine.tuning.eyeGuardMinutes || 15) * 60;
      if (!eyeBannerShownThisSession && save.playSecondsToday >= limitSec) {
        eyeBannerShownThisSession = true;
        $('eyeGuardToast')?.classList.remove('hidden');
      }
    }
  }, 5000);
}

function setupDebugApi() {
  window.__xiaoyuDebug = {
    getState: () => {
      const s = engine?.state || {};
      const q = s.activeGate?.question || null;
      return {
        phase: s.phase,
        subject: s.subject,
        edition: save.edition,
        mathGrade: save.mathGrade,
        engMode: save.engMode,
        heroId: s.heroId,
        squad: s.squad,
        shield: s.shield,
        streak: s.streak,
        score: s.score,
        laneCount: s.laneCount,
        targetLane: s.targetLane,
        visualLane: s.visualLane,
        gatesCleared: s.gatesCleared,
        totalGates: s.totalGates,
        bossHp: s.bossHp,
        bossMaxHp: s.bossMaxHp,
        activeGate: s.activeGate ? {
          index: s.activeGate.index,
          isStrategy: s.activeGate.isStrategy,
          lanes: s.activeGate.lanes,
          z: Number(s.activeGate.z.toFixed(3)),
          prompt: s.activeGate.prompt,
          options: s.activeGate.options.map((o) => ({ label: o.label, isCorrect: !!o.isCorrect })),
        } : null,
        activeWord: q?.word?.en || null,
        audio: getAudioTelemetry(),
        stars: save.stars,
        wrongWordsCount: (save.wrongWords?.[save.edition] || []).length,
      };
    },
    setLane: (lane) => engine?.setLane(lane),
    forcePassGate: (correct = true) => engine?.forcePassGate(correct),
    jumpToBoss: () => engine?.jumpToBoss(),
    tuning: {
      get: () => engine?.tuning,
      set: (patch) => engine?.setTuning(patch),
    },
    runSelfTests: () => {
      const results = {};
      // 1. 画布尺寸与有限数值校验
      const c = $('gameCanvas');
      const rect = c.getBoundingClientRect();
      const s = engine.state;
      const finiteOk = Number.isFinite(s.squad) && Number.isFinite(s.score) && Number.isFinite(s.visualLane);
      results.finiteState = { pass: finiteOk, detail: `squad=${s.squad}, score=${s.score}` };
      results.canvasProportional = {
        pass: rect.width > 0 && rect.height > 0 && Math.abs((rect.width / rect.height) - (9 / 16)) < 0.03,
        detail: `${Math.round(rect.width)}x${Math.round(rect.height)}`,
      };

      // 2. 双科出题 3 选项去重自检（各抽 20 题）
      let dupCount = 0;
      for (const g of MATH_GRADES) {
        const prev = save.subject;
        save.subject = 'math';
        save.mathGrade = g.id;
        for (let i = 0; i < 5; i++) {
          const q = buildRunQueue(save, 1, 99)[0].question;
          const labels = new Set(q.options.map((o) => o.label));
          if (labels.size !== 3 || q.options.filter((o) => o.isCorrect).length !== 1) dupCount += 1;
        }
        save.subject = prev;
      }
      results.mathOptionsUnique = { pass: dupCount === 0, detail: `dups=${dupCount}` };

      // 3. 离线单词发音路径正则验证
      const applePath = resolveWordAudioUrl('apple');
      const pathOk = applePath === './assets/audio/words/w_apple.mp3';
      results.audioPathRegex = { pass: pathOk, detail: String(applePath) };

      return results;
    },
  };
}

async function init() {
  const canvas = $('gameCanvas');
  engine = new GateRushEngine(canvas, {
    onLaneStep: () => playSfx('click'),
    onGateSpawn: (gate) => {
      updatePlayingHud();
      updateQuestionBanner(gate);
    },
    onGateAnswer: (q, isCorrect) => {
      if (isCorrect) {
        playComboScale(engine.state.streak);
        if (q.subject === 'english' && q.word && q.mode !== 'listen_en') {
          // 撞对时温和发一声真美音加深记忆
          speakWord(q.word.en);
        }
      } else {
        playSfx('hurt');
        showGentleCorrection(q.explain || q.answer);
        pushSideWrongItem({ prompt: q.prompt, answer: q.answer });
      }
      if (q.subject === 'english' && q.word) {
        recordEnglishAnswer(save, q.word, isCorrect);
        persistSave(save);
      }
      updatePlayingHud();
    },
    onStrategyGate: () => {
      playSfx('combo');
      updatePlayingHud();
    },
    onBossStart: () => {
      stopAllVoice();
      playSfx('shield');
      updatePlayingHud();
      updateQuestionBanner(null);
    },
    onBossClashTick: () => {
      playSfx('impact');
      updatePlayingHud();
    },
    onFinish: (won, res) => {
      stopAllVoice();
      playSfx(won ? 'success' : 'failure');
      renderResult(won, res);
    },
  });

  const tuning = await loadOptionalTuning();
  engine.setTuning(tuning);

  inputCtrl = new LaneInputController(canvas, {
    getLaneCount: () => engine?.state.laneCount || 3,
    getCurrentLane: () => engine?.state.targetLane ?? 1,
    isActive: () => engine?.state.phase === 'running',
    onSetLane: (lane) => engine?.setLane(lane),
    onStepLane: (d) => engine?.stepLane(d),
    onReplayAudio: () => {
      const q = engine?.state.activeGate?.question;
      if (q?.word) speakWord(q.word.en);
    },
    onTogglePause: () => {
      if (engine.state.phase === 'running' || engine.state.phase === 'boss') {
        engine.pause();
        stopAllVoice();
        showOverlay('paused');
      } else if (engine.state.phase === 'paused') {
        engine.resume();
        showOverlay('playing');
      }
    },
    onFirstGesture: () => unlockAudio(),
  });

  bindEvents();
  renderLobby();
  showOverlay('lobby');
  setupEyeGuard();
  setupDebugApi();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
  return {};
})();

})();