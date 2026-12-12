import type { FC } from "react";
import { redirect } from "next/navigation";
import { routes } from "@/consts/routes";

const HomePage: FC = () => redirect(routes.townSquare);

export default HomePage;
