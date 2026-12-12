"use client";

import { useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import {
  getAccessoryGroup,
  getShopCategory,
  normalizeShopSearchParams,
} from "@/lib/shop/category";

export const useFactoryShopNavigation = () => {
  const searchParams = useSearchParams();
  const category = getShopCategory(searchParams.get("category"));
  const accessoryGroup = getAccessoryGroup(searchParams.get("subcategory"));
  const previousAccessoryGroup = useRef(accessoryGroup);
  const highlightDark =
    category === "sauces" && searchParams.get("highlight") === "dark";
  const catalogRef = useRef<HTMLElement | null>(null);
  const darkPurchaseRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (category === "accessories") {
      previousAccessoryGroup.current = accessoryGroup;
    }
    const normalized = normalizeShopSearchParams(
      new URLSearchParams(searchParams.toString()),
      category,
      accessoryGroup,
    );
    if (searchParams.toString() === normalized.toString()) return;
    const url = new URL(window.location.href);
    url.search = normalized.toString();
    window.history.replaceState(null, "", url);
  }, [category, accessoryGroup, searchParams]);

  useEffect(() => {
    if (!highlightDark) return;
    catalogRef.current?.focus({ preventScroll: true });
    darkPurchaseRef.current?.scrollIntoView({
      block: "center",
      inline: "nearest",
    });
    const timer = setTimeout(() => {
      const url = new URL(window.location.href);
      if (url.searchParams.get("highlight") === "dark") {
        url.searchParams.delete("highlight");
        window.history.replaceState(null, "", url);
      }
    }, 4000);
    return () => clearTimeout(timer);
  }, [highlightDark]);

  const selectCategory = (key: "category" | "subcategory", value: string) => {
    const url = new URL(window.location.href);
    url.searchParams.delete("highlight");
    const nextCategory = key === "category" ? getShopCategory(value) : category;
    const nextGroup =
      key === "subcategory"
        ? getAccessoryGroup(value)
        : previousAccessoryGroup.current;
    if (key === "subcategory") previousAccessoryGroup.current = nextGroup;
    url.search = normalizeShopSearchParams(
      url.searchParams,
      nextCategory,
      nextGroup,
    ).toString();
    window.history.replaceState(null, "", url);
  };

  return {
    category,
    accessoryGroup,
    highlightDark,
    catalogRef,
    darkPurchaseRef,
    selectCategory,
  };
};
