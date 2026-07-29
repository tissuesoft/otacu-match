import {
  computeCompatScore,
  chatModesCompatible,
  opennessCompatible,
} from "../src/lib/matching/score.ts";

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

assert(chatModesCompatible(["one_to_one"], ["one_to_one", "group"]), "o2o vs both");
assert(!chatModesCompatible(["one_to_one"], ["group"]), "o2o vs group");
assert(opennessCompatible(["strict"], ["balanced"]), "strict-balanced");
assert(!opennessCompatible(["strict"], ["open"]), "strict-open");
assert(opennessCompatible(["strict", "balanced"], ["open"]), "multi openness");

const score = computeCompatScore({
  myTags: ["a", "b", "c"],
  theirTags: ["a", "b", "d"],
  myPurposes: ["friend"],
  theirPurposes: ["friend", "event"],
  myRegion: "서울 마포구",
  theirRegion: "서울 마포구",
  myOpenness: ["balanced"],
  theirOpenness: ["balanced"],
  myChatModes: ["one_to_one", "group"],
  theirChatModes: ["one_to_one"],
});
assert(score !== null && score > 0, "score positive");

const filtered = computeCompatScore({
  myTags: ["a"],
  theirTags: ["a"],
  myPurposes: ["friend"],
  theirPurposes: ["friend"],
  myRegion: null,
  theirRegion: null,
  myOpenness: ["strict"],
  theirOpenness: ["open"],
  myChatModes: ["one_to_one"],
  theirChatModes: ["one_to_one"],
});
assert(filtered === null, "strict-open filtered");

console.log("matching score tests ok");
