import React, { useEffect, useRef } from 'react';

/**
 * Custom hook to detect clicks outside of a specified element.
 * @param callback The function to execute when a click outside the element occurs.
 * @returns A RefObject (which internally handles T | null) to be attached to the target DOM element.
 * @template T The type of the HTML element this hook will be attached to (e.g., HTMLDivElement).
 */
const useOutsideClick = <T extends HTMLElement>(callback: () => void): React.RefObject<T> => {
  // Use React.useRef<T>(null) to correctly type the ref.
  // The 'as React.RefObject<T>' assertion is often used here
  // because while useRef returns a MutableRefObject<T | null>,
  // a DOM element ref is often consumed as a RefObject<T> by components,
  // and we handle the null check inside useEffect.
  const ref = useRef<T>(null) as React.RefObject<T>; 

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      // The crucial null and containment check.
      // We check for (ref.current as any) to handle the temporary null state safely
      // before it gets mounted to the DOM element.
      if (ref.current && !ref.current.contains(event.target as Node)) {
        callback(); 
      }
    };

    document.addEventListener('mousedown', handleClick);

    return () => {
      document.removeEventListener('mousedown', handleClick);
    };
  }, [callback]);

  // Return the ref object to be used by the component
  return ref;
};

export default useOutsideClick;