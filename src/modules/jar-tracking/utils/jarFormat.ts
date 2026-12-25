import dayjs from "dayjs";

export const formatDate = (date: string) => dayjs(date).format("DD MMM YYYY");

export const jars = (n: number) => `${n.toLocaleString("en-IN")} ${n === 1 ? "jar" : "jars"}`;

export const daysAgoText = (date: string) => {
  const days = dayjs().startOf("day").diff(dayjs(date), "day");
  return days <= 0 ? "Today" : days === 1 ? "Yesterday" : `${days} days ago`;
};
