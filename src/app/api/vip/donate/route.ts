import { requestPayment } from "@/lib/manual-payments";
export function POST(request: Request) { return requestPayment("donation", request); }
