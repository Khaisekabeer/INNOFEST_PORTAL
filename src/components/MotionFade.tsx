"use client";

import { motion } from "framer-motion";
import React from "react";

export function MotionSection({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className={className}>
      {children}
    </motion.section>
  );
}

export function MotionArticle({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.article initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.25 }} className={className}>
      {children}
    </motion.article>
  );
}