type DebounceFunction<T extends (...args: any[]) => void> = (
  func: T,
  delay: number
) => (...args: Parameters<T>) => void;

export const debounce: DebounceFunction<any> = (func, delay) => {
  let timer: ReturnType<typeof setTimeout>;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => func(...args), delay);
  };
};

export const formatRank = (rank: number | string) => {
  const num = typeof rank === "string" ? parseInt(rank) : rank;
  if (num >= 1000) {
    return (num / 1000).toFixed(0) + "k"; // 2354 -> 2k
  }
  return num.toString();
};

export const truncateName = (name: string, maxLength: number) => {
  if (name.length > maxLength) {
    return name.slice(0, maxLength) + "...";
  }
  return name;
};
