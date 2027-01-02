export const ticks = (price) => Math.round(price * 10000);
export const euros = (cost) => "€ " + Number(cost.toFixed(0)).toLocaleString("nl-NL");
