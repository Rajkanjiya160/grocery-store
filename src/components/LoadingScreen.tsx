export default function LoadingScreen() {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-white">
      <img src="/icons/icon-192.png" alt="" className="h-24 w-24 rounded-3xl" />
      <div className="h-7 w-7 animate-spin rounded-full border-[3px] border-green-200 border-t-green-600" />
    </div>
  );
}
