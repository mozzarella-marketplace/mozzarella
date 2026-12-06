import type { FC } from "react";
import { redirect } from "next/navigation";

const HomePage: FC = () => redirect("/town-square");

export default HomePage;
