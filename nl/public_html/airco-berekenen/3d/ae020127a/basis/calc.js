import { geometry } from "./geometry.js";
import { ticks, euros } from "./price.js";
import { num } from "./nl.js";
export function calc(r) {
    const { square } = geometry(r), a = r.calc;
    const v = AircoCalculator.calculate({
        lengthMeters: r.L ? square : r.w / 1000,
        widthMeters: r.L ? 1 : r.d / 1000,
        heightMeters: r.h / 1000,
        baseLoadWattsPerCubicMeter: a.load,
        roomTypeFactor: a.roomType,
        solarGainFactor: a.sun,
        occupants: a.people,
        extraHeatWatts: a.extra,
        seasonalEfficiency: a.seer,
        usageHoursPerYear: a.hours,
        electricityPricePerKwh: ticks(a.price) / 10000,
    });
    return {
        kw: v.requiredCoolingKw, btu: v.btuPerHour, priced: a.price > 0,
        kwh: v.electricityUseKwh,
        cost: v.yearlyElectricityCost,
        vol: v.volumeCubicMeters,
        square,
    };
}
export const format = (a) => [
    a.kw.toFixed(1).replace(".", ",") + " kW",
    num(Math.round(a.kwh)) + " kWh",
    a.priced ? euros(a.cost) : "tarief ontbreekt",
];
export function total(rooms) {
    return rooms.map(calc).reduce((a, c) => ({
        kw: a.kw + c.kw, priced: a.priced && c.priced,
        kwh: a.kwh + c.kwh,
        cost: a.cost + c.cost,
        vol: a.vol + c.vol,
        square: a.square + c.square,
    }));
}
