import React, { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";

const SCROLL_THRESHOLD = 240;

const ScrollToTopButton = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const checkScroll = () => {
      if (window.scrollY > SCROLL_THRESHOLD) {
        setVisible(true);
        return;
      }
      const containers = document.querySelectorAll("main, [data-scroll-container]");
      const anyScrolled = Array.from(containers).some((el) => el.scrollTop > SCROLL_THRESHOLD);
      setVisible(anyScrolled);
    };

    window.addEventListener("scroll", checkScroll, { passive: true, capture: true });
    checkScroll();
    return () => window.removeEventListener("scroll", checkScroll, { capture: true });
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    document.querySelectorAll("main, [data-scroll-container]").forEach((el) => {
      if (el.scrollTop > 0) {
        el.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
  };

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={scrollToTop}
      aria-label="Back to top"
      title="Back to top"
      className="fixed bottom-24 right-8 z-40 w-14 h-14 flex items-center justify-center rounded-full bg-[#ff0000] hover:bg-red-700 text-white shadow-lg transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
    >
      <ArrowUp size={22} />
    </button>
  );
};

export default ScrollToTopButton;
