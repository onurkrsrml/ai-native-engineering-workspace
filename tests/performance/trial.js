import http from "k6/http";
import { check, sleep } from "k6";
export const options = {
  vus: 1,
  iterations: 10,
  thresholds: { http_req_failed: ["rate==0"], checks: ["rate==1"] },
};
export default function () {
  const response = http.get(__ENV.URL, { headers: { Host: __ENV.TRIAL_HOST } });
  check(response, {
    "boş deneme okunabiliyor": (r) =>
      r.status === 200 && r.json("trial") === null,
  });
  sleep(0.1);
}
