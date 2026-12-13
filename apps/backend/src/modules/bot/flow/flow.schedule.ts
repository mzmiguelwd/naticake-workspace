import {
  addDaysToLocalDate,
  getLocalParts,
  minuteToTime,
} from '../../../shared/time/business-calendar.js';
import { BOT_DEFAULTS } from '../bot.constants.js';
import { formatMinute12h, formatShortLocalDate } from '../bot.format.js';
import { priceCart } from '../tools/cart.js';
import { FLOW_IDS, idleFlow } from './flow.constants.js';
import { FLOW_MESSAGES, withPrefix } from './flow.messages.js';
import type { FlowRuntime, FlowSteps } from './flow.types.js';
import { availableDays, availableSlots } from './slots.js';

type ScheduleSteps = Pick<
  FlowSteps,
  'askMethod' | 'askAddress' | 'showDays' | 'showTimes' | 'chooseTime'
>;

/** Pickup or delivery (with address), then day and time from the business schedule. */
export function createScheduleSteps(rt: FlowRuntime, steps: FlowSteps): ScheduleSteps {
  const { context, ctx, deps, flow, send } = rt;

  const prepMinutes = async () =>
    priceCart(context.cart, await deps.tools.getMenu()).maxPrepMinutes || BOT_DEFAULTS.prepMinutes;

  return {
    async askMethod() {
      context.flow = { ...flow, step: 'choosing_method', productId: null };
      await send.buttons(FLOW_MESSAGES.askMethod(await deps.getDeliveryPolicy()), [
        { id: FLOW_IDS.methodDelivery, title: FLOW_MESSAGES.methodButtons.delivery },
        { id: FLOW_IDS.methodPickup, title: FLOW_MESSAGES.methodButtons.pickup },
      ]);
    },

    async askAddress(hint) {
      context.flow = { ...flow, step: 'awaiting_address', method: 'DELIVERY' };
      await send.text(withPrefix(hint, FLOW_MESSAGES.askAddress));
    },

    async showDays(prefix) {
      const schedule = await deps.tools.getSchedule();
      const days = availableDays(schedule, ctx.now, await prepMinutes());
      if (days.length === 0) {
        context.flow = idleFlow();
        await send.text(FLOW_MESSAGES.noDays);
        return;
      }

      const today = getLocalParts(ctx.now).date;
      const tomorrow = addDaysToLocalDate(today, 1);
      context.flow = { ...context.flow, step: 'choosing_day', day: null };
      await send.list(withPrefix(prefix, FLOW_MESSAGES.askDay), FLOW_MESSAGES.dayButton, [
        {
          title: FLOW_MESSAGES.daysSection,
          rows: days.map((day) => ({
            id: FLOW_IDS.day(day.date),
            title:
              day.date === today
                ? FLOW_MESSAGES.today(formatShortLocalDate(day.date))
                : day.date === tomorrow
                  ? FLOW_MESSAGES.tomorrow(formatShortLocalDate(day.date))
                  : formatShortLocalDate(day.date),
            description: FLOW_MESSAGES.dayFirstSlot(formatMinute12h(day.firstSlotMinute)),
          })),
        },
      ]);
    },

    async showTimes(date) {
      const slots = availableSlots(
        date,
        await deps.tools.getSchedule(),
        ctx.now,
        await prepMinutes(),
      );
      if (slots.length === 0) {
        await steps.showDays(FLOW_MESSAGES.dayFull);
        return;
      }
      context.flow = { ...context.flow, step: 'choosing_time', day: date };
      await send.list(FLOW_MESSAGES.askTime(formatShortLocalDate(date)), FLOW_MESSAGES.timeButton, [
        {
          title: FLOW_MESSAGES.timesSection,
          rows: slots.map((minute) => ({
            id: FLOW_IDS.time(minuteToTime(minute)),
            title: formatMinute12h(minute),
          })),
        },
      ]);
    },

    async chooseTime(time) {
      const { method, address, day } = context.flow;
      if (!method || !day) {
        await steps.askMethod();
        return;
      }
      const result = await rt.runTool('set_delivery', {
        method,
        ...(method === 'DELIVERY' && address ? { address } : {}),
        date: day,
        time,
      });
      if (!result.ok) {
        await steps.showDays(FLOW_MESSAGES.chooseAnother(String(result.error)));
        return;
      }
      await steps.showSummary();
    },
  };
}
