"use client";

import dayjs from "dayjs";
import React from "react";
import { DatePicker, Tooltip } from "antd";
import { Dayjs } from "dayjs";
import {
  Controller,
  Control,
  FieldErrors,
  get,
  RegisterOptions,
} from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";

const { RangePicker } = DatePicker;

interface CustomDateRangeProps {
  /** Single-date mode for fields such as bill date; ranges remain the default. */
  singleDate?: boolean;
  disabledAfter?: Dayjs;
  pickerOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onSingleChange?: (date: Dayjs | null) => void;
  onInputChange?: (value: string) => void;
  label?: string;
  name: string;
  control: Control<any>;
  errors: FieldErrors;
  placeholder?: [string, string];
  isrequired?: boolean;
  rules?: RegisterOptions;
  disabled?: boolean;
  size?: "large" | "middle" | "small";
  disableFuture?: boolean;
  onChange?: (dates: [Dayjs | null, Dayjs | null]) => void;
}

const CustomDateRange: React.FC<CustomDateRangeProps> = ({
  singleDate = false,
  disabledAfter,
  pickerOpen,
  onOpenChange,
  onSingleChange,
  onInputChange,
  label,
  name,
  control,
  errors,
  placeholder,
  isrequired,
  rules,
  disabled = false,
  size = "middle",
  onChange,
  disableFuture = false,
}) => {
  const errorMessage = get(errors, name)?.message;

  return (
    <Controller
      name={name}
      control={control}
      rules={rules}
      render={({ field: { onChange: fieldChange, value, ref, onBlur } }) => (
        <div className="w-full" onInputCapture={singleDate ? (event) => {
          if (event.target instanceof HTMLInputElement) onInputChange?.(event.target.value);
        } : undefined}>
          {/* Label */}
          {label && (
            <label htmlFor={name} className="flex justify-start py-1 items-center text-sm font-medium text-gray-700">
              {label}
              {isrequired && <span className="text-red-500 ml-1">*</span>}
            </label>
          )}

          {/* Date Range Picker with Tooltip */}
          <Tooltip
            placement="bottom"
            color="#fd8484"
            title={errorMessage || null}
          >
            {singleDate ? <DatePicker
              id={name}
              name={name}
              ref={ref}
              onBlur={onBlur}
              aria-label={label || "Date"}
              aria-invalid={Boolean(errorMessage)}
              aria-describedby={errorMessage ? `${name}-error` : undefined}
              size={size}
              style={{ width: "100%" }}
              disabled={disabled}
              value={value}
              format="YYYY-MM-DD"
              placeholder="YYYY-MM-DD"
              inputReadOnly={false}
              preserveInvalidOnBlur
              showNow={false}
              open={pickerOpen}
              onOpenChange={onOpenChange}
              defaultPickerValue={disabledAfter}
              disabledDate={(current) => Boolean(disableFuture && current && current.format("YYYY-MM-DD") > (disabledAfter ?? dayjs()).format("YYYY-MM-DD"))}
              status={errorMessage ? "error" : undefined}
              onChange={(date) => { fieldChange(date); onSingleChange?.(date); }}
            /> : <RangePicker
              id={name}
              size={size}
              style={{ width: "100%" }}
              disabled={disabled}
              placeholder={placeholder || ["Start Date", "End Date"]}
              value={value}
              format="YYYY-MM-DD"
              disabledDate={
                disableFuture
                  ? (current) => current && current.isAfter(dayjs(), "day")
                  : undefined
              }
              status={errorMessage ? "error" : undefined}
              onChange={(dates) => {
                fieldChange(dates);
                onChange?.(dates as [Dayjs | null, Dayjs | null]);
              }}
            />}
          </Tooltip>

          {/* Error Message */}
          <ErrorMessage
            errors={errors}
            name={name}
            render={({ message }) => (
              <p id={`${name}-error`} role="alert" className="text-red-500 text-sm mt-1">{message}</p>
            )}
          />
        </div>
      )}
    />
  );
};

export default CustomDateRange;
