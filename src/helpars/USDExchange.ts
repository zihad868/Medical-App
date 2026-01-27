async function getRateToUSD(currency: string): Promise<number> {
  const response = await fetch(
    `https://api.exchangerate.host/latest?base=${currency}&symbols=USD`
  );

  const data = await response.json();

  if (!data?.rates?.USD) {
    throw new Error("Failed to fetch exchange rate");
  }

  return data.rates.USD;
}

export default getRateToUSD;
