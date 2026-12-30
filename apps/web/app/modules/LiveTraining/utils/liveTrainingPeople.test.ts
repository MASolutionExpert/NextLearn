import { getLiveTrainingEditableHostIds, getLiveTrainingPeopleList } from "./liveTrainingPeople";

import type { LiveTrainingDetails } from "~/modules/LiveTraining/liveTraining.types";

const training = {
  author: { id: "organizer" },
  hosts: [
    { id: "organizer" },
    { id: "owner", inherited: true },
    { id: "teacher", inherited: true },
    { id: "operator", inherited: true, direct: true },
    { id: "guest-host" },
  ],
} as unknown as LiveTrainingDetails;

describe("course hosts in a linked session", () => {
  it("lists the organizer once alongside inherited and direct hosts", () => {
    expect(getLiveTrainingPeopleList(training, "Host").map((person) => person.id)).toEqual([
      "organizer",
      "owner",
      "teacher",
      "operator",
      "guest-host",
    ]);
  });

  it("only sends independently editable hosts back to the session", () => {
    expect(getLiveTrainingEditableHostIds(training)).toEqual(["guest-host"]);
  });
});
