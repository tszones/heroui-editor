import { imageSteps } from './image-steps.mjs';
import { menuSteps } from './menu-steps.mjs';
import { panelSteps } from './panel-steps.mjs';
import { phoneSteps } from './phone-steps.mjs';

/**
 * How to reach each surface. Every step finds its controls by the labels of
 * the language on screen, so a missing or doubled label shows up here too.
 */
export const steps = {
  ...menuSteps,
  ...imageSteps,
  ...panelSteps,
  ...phoneSteps,
};
