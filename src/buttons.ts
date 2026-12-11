// Otman's buttons as class strings, for the package's own components (apps keep their own .btn / customButtonEnabled
// classes, which look the same). Pills with a soft shadow; no colour transitions (the UI system has no animations).

const shadow = "shadow-[0_0_4px_rgba(0,0,0,0.1)]";
const solid = "border border-logoblue bg-logoblue text-white hover:bg-[#212985]";
const ghost = "border border-linePrimary bg-white text-textColorSecond hover:bg-black/[0.03] hover:text-logoblue";
const pill = `inline-flex max-w-full cursor-pointer items-center justify-center gap-1.5 rounded-full px-4 py-2 text-center text-sm font-medium ${shadow} md:py-1.5 md:whitespace-nowrap`;
/** The save bar's and modals' big buttons: rounded rectangles at least 44px tall. */
const big = `inline-flex min-h-11 cursor-pointer items-center justify-center rounded-lg px-6 py-2.5 text-base font-semibold ${shadow}`;

/** The primary pill (Otman's customButtonEnabled / .btn). */
export const buttonClass = `${pill} ${solid}`;
/** The secondary pill (Otman's customButtonDefault / .btn-ghost). */
export const ghostButtonClass = `${pill} ${ghost}`;
export const bigButtonClass = `${big} ${solid}`;
export const bigGhostButtonClass = `${big} ${ghost}`;
/** A dangerous action: red text that underlines on hover, never a red button. */
export const dangerButtonClass = "cursor-pointer text-sm text-red-600 hover:underline";
