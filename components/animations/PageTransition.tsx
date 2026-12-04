"use client";

import React, { useEffect } from "react";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";

interface PageTransitionProps {
  children: React.ReactNode;
}

export const PageTransition: React.FC<PageTransitionProps> = ({ children }) => {
  const pathname = usePathname();
  const shouldReduceMotion = useReducedMotion();

  // Ensure scroll is restored to top when navigating to a new route
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);

  // Accessibility: respect prefers-reduced-motion
  if (shouldReduceMotion) {
    return <div className="w-full min-h-screen">{children}</div>;
  }

  return (
    <motion.div
      key={pathname}
      initial={false}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
      className="w-full min-h-screen flex flex-col"
    >
      {children}
    </motion.div>
  );
};
