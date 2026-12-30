import { Input } from "@/components/ui/input";

import { cn } from "@/lib/utils";
import React from "react";
import {
  Period,
  TimePickerType,
  extractInsertedDigits,
  getArrowByType,
  getDateByType,
  setDateByType,
} from "./time-picker-utils";

export interface TimePickerInputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  picker: TimePickerType;
  date: Date | undefined;
  setDate: (date: Date | undefined) => void;
  period?: Period;
  onRightFocus?: () => void;
  onLeftFocus?: () => void;
}

const TimePickerInput = React.forwardRef<
  HTMLInputElement,
  TimePickerInputProps
>(
  (
    {
      className,
      type = "tel",
      value,
      id,
      name,
      date = new Date(new Date().setHours(0, 0, 0, 0)),
      setDate,
      onChange,
      onKeyDown,
      onKeyUp,
      onBlur,
      onFocus,
      picker,
      period,
      onLeftFocus,
      onRightFocus,
      ...props
    },
    ref
  ) => {
    const [flag, setFlag] = React.useState<boolean>(false);
    const [prevIntKey, setPrevIntKey] = React.useState<string>("0");
    const keyDownHandledRef = React.useRef<boolean>(false);

    /**
     * allow the user to enter the second digit within 2 seconds
     * otherwise start again with entering first digit
     */
    React.useEffect(() => {
      if (flag) {
        const timer = setTimeout(() => {
          setFlag(false);
        }, 2000);

        return () => clearTimeout(timer);
      }
    }, [flag]);

    const calculatedValue = React.useMemo(() => {
      return getDateByType(date, picker);
    }, [date, picker]);

    const applyDigits = (digits: string) => {
      let nextFlag = digits.length > 1 ? false : flag;
      let nextPrevIntKey = prevIntKey;
      let currentValue = calculatedValue;
      let nextDate = new Date(date);
      let shouldFocusRight = false;

      for (const key of digits) {
        /*
         * If picker is '12hours' and the first digit is 0, then the second digit is automatically set to 1.
         * The second entered digit will break the condition and the value will be set to 10-12.
         */
        const newValue =
          picker === "12hours" &&
          nextFlag &&
          currentValue.slice(1, 2) === "1" &&
          nextPrevIntKey === "0"
            ? "0" + key
            : !nextFlag
            ? "0" + key
            : currentValue.slice(1, 2) + key;

        if (picker === "12hours") nextPrevIntKey = key;
        if (nextFlag) shouldFocusRight = true;
        nextFlag = !nextFlag;
        nextDate = setDateByType(new Date(nextDate), newValue, picker, period);
        currentValue = getDateByType(nextDate, picker);
      }

      if (picker === "12hours") setPrevIntKey(nextPrevIntKey);
      if (shouldFocusRight) onRightFocus?.();
      setFlag(nextFlag);
      setDate(nextDate);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      keyDownHandledRef.current = false;
      if (
        e.key === "Tab" ||
        e.key === "Unidentified" ||
        e.key === "Process" ||
        e.keyCode === 229 ||
        Boolean(e.nativeEvent?.isComposing)
      ) {
        return;
      }
      e.preventDefault();
      if (e.key === "ArrowRight") onRightFocus?.();
      if (e.key === "ArrowLeft") onLeftFocus?.();
      if (["ArrowUp", "ArrowDown"].includes(e.key)) {
        const step = e.key === "ArrowUp" ? 1 : -1;
        const newValue = getArrowByType(calculatedValue, step, picker);
        if (flag) setFlag(false);
        const tempDate = new Date(date);
        setDate(setDateByType(tempDate, newValue, picker, period));
      }
      if (e.key >= "0" && e.key <= "9") {
        keyDownHandledRef.current = true;
        applyDigits(e.key);
      }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      e.preventDefault();
      onChange?.(e);

      if (keyDownHandledRef.current) {
        keyDownHandledRef.current = false;
        return;
      }

      const nativeEvent = e.nativeEvent as InputEvent | undefined;
      const digits = extractInsertedDigits(
        String(value || calculatedValue),
        e.target.value,
        nativeEvent?.data,
        nativeEvent?.inputType
      );

      if (!digits) return;

      applyDigits(digits);
    };

    return (
      <Input
        ref={ref}
        id={id || picker}
        name={name || picker}
        className={cn(
          "w-[48px] text-center font-mono text-base tabular-nums caret-transparent focus:bg-accent focus:text-accent-foreground [&::-webkit-inner-spin-button]:appearance-none",
          className
        )}
        value={value || calculatedValue}
        onChange={handleChange}
        type={type}
        inputMode="decimal"
        onKeyDown={(e) => {
          onKeyDown?.(e);
          handleKeyDown(e);
        }}
        onKeyUp={(e) => {
          keyDownHandledRef.current = false;
          onKeyUp?.(e);
        }}
        onBlur={(e) => {
          keyDownHandledRef.current = false;
          onBlur?.(e);
        }}
        onFocus={(e) => {
          keyDownHandledRef.current = false;
          onFocus?.(e);
        }}
        {...props}
      />
    );
  }
);

TimePickerInput.displayName = "TimePickerInput";

export { TimePickerInput };
