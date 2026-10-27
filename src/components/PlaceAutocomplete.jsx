import React, { useEffect, useRef, useState } from "react";
import { MapPin, LoaderCircle } from "lucide-react";
import { apiFetch } from "../lib/api";

/**
 * Text box with location suggestions while typing, like Grab / Move It.
 *
 * <PlaceAutocomplete value={venue} onChange={setVenue} onSelect={(place) => ...} />
 * place = { label, name, detail, lat, lng }
 */
const PlaceAutocomplete = ({ value, onChange, onSelect, onBlur, placeholder, className = "", inputClassName = "" }) => {
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [active, setActive] = useState(-1);
  const boxRef = useRef(null);
  const skipNext = useRef(false); // don't search again right after picking a suggestion
  const inputRef = useRef(null);
  // Only search/show suggestions while the client is typing in this box
  // (not when the text was filled in by the map picker).
  const isFocused = () => document.activeElement === inputRef.current;

  useEffect(() => {
    const q = (value || "").trim();
    if (skipNext.current) {
      skipNext.current = false;
      return undefined;
    }
    if (q.length < 3 || !isFocused()) {
      setResults([]);
      setError("");
      return undefined;
    }
    const timer = setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        const rows = await apiFetch(`/bookings/places?q=${encodeURIComponent(q)}`);
        setResults(rows);
        setActive(-1);
        setOpen(isFocused());
        if (!rows.length) setError("No matching places. Try adding the city, or use Pin on map.");
      } catch (err) {
        setResults([]);
        setError(err.message);
        setOpen(isFocused());
      } finally {
        setLoading(false);
      }
    }, 450);
    return () => clearTimeout(timer);
  }, [value]);

  // Close the list when clicking elsewhere
  useEffect(() => {
    const onDown = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const choose = (place) => {
    skipNext.current = true;
    setOpen(false);
    setResults([]);
    onSelect(place);
  };

  const onKeyDown = (e) => {
    if (!open || !results.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (i + 1) % results.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i <= 0 ? results.length - 1 : i - 1));
    } else if (e.key === "Enter" && active >= 0) {
      e.preventDefault();
      choose(results[active]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div className={`relative ${className}`} ref={boxRef}>
      <div className="relative">
        <MapPin size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-red-500 pointer-events-none" />
        <input
          ref={inputRef}
          type="text"
          value={value}
          placeholder={placeholder}
          autoComplete="off"
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => results.length && setOpen(true)}
          onKeyDown={onKeyDown}
          onBlur={onBlur}
          className={`pl-10 pr-10 ${inputClassName}`}
        />
        {loading && (
          <LoaderCircle size={15} className="absolute right-4 top-1/2 -translate-y-1/2 text-neutral-500 animate-spin" />
        )}
      </div>

      {open && (results.length > 0 || error) && (
        <div className="absolute left-0 right-0 z-50 mt-2 bg-[#0e121a] border border-[#1b212f] rounded-xl shadow-2xl shadow-black/60 overflow-hidden max-h-72 overflow-y-auto">
          {results.map((r, i) => (
            <button
              key={`${r.lat}-${r.lng}-${i}`}
              type="button"
              onMouseDown={(e) => e.preventDefault()} // keep focus so onBlur doesn't fire first
              onClick={() => choose(r)}
              onMouseEnter={() => setActive(i)}
              className={`w-full text-left px-4 py-3 flex items-start gap-3 border-b border-[#141824] last:border-0 cursor-pointer ${
                active === i ? "bg-[#1b212f]" : "hover:bg-[#151a26]"
              }`}
            >
              <MapPin size={15} className="text-red-500 shrink-0 mt-0.5" />
              <span className="min-w-0">
                <span className="block text-xs font-bold text-white truncate">{r.name || r.label}</span>
                {r.detail && <span className="block text-[11px] text-neutral-500 truncate">{r.detail}</span>}
              </span>
            </button>
          ))}
          {error && <p className="px-4 py-3 text-xs text-amber-500">{error}</p>}
        </div>
      )}
    </div>
  );
};

export default PlaceAutocomplete;
