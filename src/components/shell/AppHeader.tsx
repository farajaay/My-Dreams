import { ModeToggle, PrivacyToggle, RefreshDataButton, VaultSwitcher } from "./HeaderControls";

export function AppHeader() {
  return (
    <header className="safe-top relative overflow-hidden bg-plum text-white">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          background:
            "radial-gradient(90% 140% at 100% 0%, rgb(140 74 100 / 0.55), transparent 60%), radial-gradient(60% 120% at 0% 100%, rgb(201 166 107 / 0.18), transparent 60%)",
        }}
      />
      <div className="relative mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5 sm:px-8 lg:flex-row lg:items-center lg:justify-between lg:py-7">
        <div>
          <p className="font-[family-name:var(--font-editorial)] text-[2rem] leading-tight font-bold sm:text-[2.6rem]">
            ثروتي وأحلامي
          </p>
          <p className="text-sm text-champagne sm:text-base">مساحتي المالية الخاصة وتنمية الثروة</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ModeToggle />
          <PrivacyToggle />
          <VaultSwitcher />
          <RefreshDataButton />
        </div>
      </div>
      <div
        aria-hidden
        className="relative h-1 bg-gradient-to-l from-champagne via-champagne-soft to-champagne"
      />
    </header>
  );
}
