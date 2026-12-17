// A slot can use a separate mobile image wherever the existing layout has distinct targets.
export const isMobileImageTarget = target => {
  const frames = target.frames || {};
  return target.kind === "source" || (Boolean(frames[390]) && !frames[834] && !frames[1440]);
};

export const supportsMobileImage = slot =>
  slot.targets.some(isMobileImageTarget) && slot.targets.some(target => !isMobileImageTarget(target));
