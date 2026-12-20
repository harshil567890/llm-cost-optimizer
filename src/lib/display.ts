const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 });
const count = new Intl.NumberFormat('en-US');

export const money = (value: number) => value > 0 && value < 0.01 ? '< $0.01' : dollars.format(value);
export const integer = (value: number) => count.format(value);
