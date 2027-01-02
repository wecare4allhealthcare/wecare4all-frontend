import { describe, expect, it } from "vitest";
import {
  isHangUpButton,
  isLeaveDialogCancel,
  shouldCompleteConsultation,
} from "../components/ZegoVideoCall";

describe("video consultation hang-up vs leave", () => {
  it("ends the consultation only after an explicit Hang Up", () => {
    expect(shouldCompleteConsultation({ cancelled: false, hangUpClicked: true, hangUpConfirmed: false })).toBe(true);
    expect(shouldCompleteConsultation({ cancelled: false, hangUpClicked: false, hangUpConfirmed: true })).toBe(true);
  });

  it("does not end the consultation on Back, refresh, or unmount", () => {
    expect(shouldCompleteConsultation({ cancelled: true, hangUpClicked: true, hangUpConfirmed: true })).toBe(false);
    expect(shouldCompleteConsultation({ cancelled: false, hangUpClicked: false, hangUpConfirmed: false })).toBe(false);
  });

  it("recognises the red Hang Up button and the confirm-dialog Cancel button", () => {
    const hangUp = document.createElement("button");
    hangUp.style.backgroundColor = "rgb(232, 84, 59)";
    const icon = document.createElement("span");
    hangUp.appendChild(icon);
    document.body.appendChild(hangUp);

    const cancel = document.createElement("button");
    cancel.textContent = "Cancel";
    document.body.appendChild(cancel);

    expect(isHangUpButton(icon)).toBe(true);
    expect(isHangUpButton(cancel)).toBe(false);
    expect(isLeaveDialogCancel(cancel)).toBe(true);

    hangUp.remove();
    cancel.remove();
  });
});
