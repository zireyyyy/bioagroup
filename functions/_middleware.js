// Bio-A Cloudflare Pages hostname-aware maintenance gate.
// Protected exact hosts: bioagroup.vn, www.bioagroup.vn, bioagroup.pages.dev.
// Public design previews: <deployment-or-branch>.bioagroup.pages.dev, GET/HEAD
// static website ONLY. Preview /api and owner-session routes stay private.
// _routes.json MUST include all paths, including assets and APIs.
import { isGoogleSearchCrawler } from "../lib/google-search-crawler.js";

const COOKIE="__Host-bioa_preview",ENTRY="/_bioa-access",TTL=14*24*60*60*1000,enc=new TextEncoder();
// ISO 3166-1 alpha-2 codes for UN M49 South-eastern Asia.
const PUBLIC_COUNTRIES = new Set(["BN", "KH", "ID", "LA", "MY", "MM", "PH", "SG", "TH", "TL", "VN"]);
const CRAWL_PATH = /^\/(?:[a-z0-9][a-z0-9_.-]*(?:\/[a-z0-9][a-z0-9_.-]*)*\/?)?$/i;
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,"0")).join("");
const unhex=s=>new Uint8Array(s.match(/.{2}/g).map(x=>parseInt(x,16)));
// Official source: assets/bioa-full.svg. Inline to keep guest /assets locked.
const BIOA_MAINTENANCE_LOGO="<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 1223 1450\" role=\"img\" aria-label=\"BIO-A Group\"><g transform=\"translate(286.5 30) scale(0.968703)\"><path d=\"M 326 376 L 325 377 L 311 378 L 310 379 L 305 379 L 300 381 L 296 381 L 276 388 L 255 399 L 245 406 L 241 410 L 236 413 L 235 415 L 223 426 L 206 449 L 201 460 L 198 464 L 195 474 L 193 477 L 188 498 L 187 499 L 187 505 L 186 506 L 186 513 L 185 514 L 185 539 L 186 540 L 187 554 L 188 555 L 192 574 L 195 579 L 198 589 L 203 597 L 203 599 L 217 620 L 236 640 L 260 657 L 267 660 L 269 662 L 271 662 L 286 669 L 304 674 L 315 675 L 316 676 L 323 676 L 324 677 L 345 677 L 346 676 L 354 676 L 355 675 L 367 674 L 371 672 L 375 672 L 379 670 L 382 670 L 390 666 L 397 664 L 411 657 L 419 651 L 422 650 L 445 630 L 455 618 L 464 605 L 471 592 L 471 590 L 474 586 L 482 561 L 482 556 L 483 555 L 484 545 L 485 544 L 486 520 L 485 519 L 485 509 L 484 508 L 484 503 L 483 502 L 481 488 L 475 470 L 469 459 L 468 455 L 455 435 L 442 420 L 432 411 L 417 400 L 414 399 L 409 395 L 387 385 L 370 380 L 361 379 L 360 378 L 353 378 L 352 377 L 346 377 L 345 376 Z M 344 411 L 376 411 L 377 412 L 387 413 L 408 420 L 410 422 L 416 424 L 427 431 L 431 435 L 436 438 L 438 441 L 449 451 L 461 468 L 471 490 L 471 493 L 473 496 L 473 500 L 475 506 L 475 511 L 476 512 L 476 541 L 475 542 L 475 548 L 473 553 L 473 557 L 471 560 L 469 569 L 456 593 L 448 603 L 436 615 L 421 626 L 398 637 L 395 637 L 387 640 L 378 641 L 377 642 L 351 643 L 350 642 L 343 642 L 342 641 L 333 640 L 313 633 L 292 621 L 274 605 L 260 586 L 258 581 L 256 579 L 256 577 L 249 562 L 249 559 L 246 550 L 246 545 L 245 544 L 245 538 L 244 537 L 244 516 L 245 515 L 246 503 L 247 502 L 249 491 L 251 488 L 253 481 L 266 458 L 287 436 L 301 426 L 315 419 L 333 413 L 343 412 Z M 379 569 L 381 571 L 399 577 L 402 577 L 408 580 L 411 580 L 434 588 L 437 588 L 437 586 L 433 580 L 433 578 L 431 576 L 429 570 L 427 568 L 413 541 L 406 543 L 393 552 L 392 554 L 386 559 Z M 361 441 L 359 442 L 352 457 L 348 463 L 347 467 L 345 469 L 339 482 L 337 484 L 337 486 L 335 488 L 334 492 L 325 507 L 315 528 L 311 534 L 310 538 L 308 540 L 300 557 L 298 559 L 297 563 L 288 578 L 288 580 L 284 586 L 285 588 L 308 572 L 318 567 L 332 558 L 334 558 L 359 546 L 368 544 L 372 542 L 375 542 L 378 540 L 396 537 L 397 536 L 404 536 L 405 535 L 411 535 L 412 534 L 431 534 L 432 533 L 436 533 L 436 532 L 434 532 L 420 526 L 405 523 L 402 520 L 397 509 L 393 503 L 393 501 L 391 499 L 376 469 L 374 467 L 374 465 L 370 459 L 366 449 Z M 361 487 L 365 493 L 370 504 L 372 506 L 374 512 L 376 514 L 376 516 L 379 520 L 378 521 L 352 524 L 340 528 L 339 526 L 345 514 L 347 512 L 359 488 Z M 611 355 L 597 338 L 574 315 L 556 300 L 542 290 L 539 289 L 536 286 L 517 276 L 515 274 L 487 261 L 476 258 L 467 254 L 460 253 L 456 251 L 452 251 L 449 249 L 445 249 L 444 248 L 436 247 L 435 246 L 430 246 L 429 245 L 427 245 L 417 265 L 414 268 L 413 271 L 407 278 L 405 282 L 378 310 L 352 328 L 339 335 L 333 337 L 333 338 L 397 338 L 398 339 L 406 339 L 407 340 L 423 342 L 450 350 L 475 362 L 485 368 L 504 382 L 516 393 L 528 406 L 539 420 L 540 423 L 543 426 L 549 436 L 558 454 L 558 456 L 562 463 L 562 466 L 564 469 L 566 479 L 569 486 L 569 491 L 570 492 L 571 503 L 572 504 L 573 521 L 574 522 L 574 539 L 573 540 L 571 564 L 569 570 L 569 575 L 564 589 L 564 592 L 562 595 L 562 598 L 545 632 L 533 649 L 517 667 L 505 678 L 492 688 L 480 696 L 459 707 L 449 710 L 444 713 L 427 717 L 423 719 L 419 719 L 413 721 L 406 721 L 405 722 L 398 722 L 397 723 L 98 723 L 97 722 L 97 520 L 96 519 L 1 519 L 1 820 L 384 820 L 385 819 L 413 818 L 414 817 L 428 816 L 429 815 L 439 814 L 448 811 L 452 811 L 456 809 L 460 809 L 484 801 L 509 789 L 511 789 L 513 787 L 524 782 L 561 757 L 574 746 L 602 717 L 619 695 L 635 669 L 645 649 L 645 647 L 652 632 L 655 621 L 657 618 L 657 615 L 659 611 L 659 608 L 665 587 L 666 575 L 668 568 L 668 561 L 669 560 L 669 551 L 670 550 L 670 512 L 669 511 L 669 502 L 668 501 L 668 494 L 666 487 L 665 475 L 664 474 L 663 465 L 661 461 L 659 450 L 646 414 L 635 392 L 633 390 L 633 388 Z M 16 123 L 15 124 L 15 470 L 72 470 L 73 469 L 73 125 L 72 124 L 29 124 L 28 123 Z M 140 1 L 140 97 L 267 97 L 268 98 L 273 98 L 274 99 L 282 100 L 285 102 L 290 103 L 302 110 L 317 124 L 328 142 L 332 156 L 332 165 L 333 166 L 332 183 L 331 184 L 330 191 L 322 208 L 317 215 L 302 229 L 282 239 L 274 240 L 273 241 L 265 241 L 264 242 L 140 242 L 140 337 L 141 338 L 269 338 L 270 337 L 283 337 L 284 336 L 303 333 L 310 330 L 313 330 L 322 327 L 331 322 L 337 320 L 357 308 L 371 297 L 388 280 L 405 257 L 413 242 L 413 240 L 420 225 L 420 222 L 423 216 L 423 213 L 426 204 L 427 194 L 428 193 L 428 186 L 429 185 L 429 154 L 428 153 L 428 146 L 427 145 L 424 126 L 416 103 L 414 101 L 414 99 L 407 85 L 399 74 L 398 71 L 384 54 L 376 46 L 359 32 L 356 31 L 353 28 L 343 22 L 327 14 L 304 6 L 300 6 L 299 5 L 296 5 L 291 3 L 286 3 L 285 2 L 278 2 L 277 1 Z M 40 1 L 33 3 L 21 9 L 16 13 L 9 21 L 2 35 L 2 39 L 1 40 L 1 58 L 2 59 L 2 63 L 7 74 L 14 83 L 21 89 L 30 94 L 40 96 L 41 97 L 56 97 L 57 96 L 61 96 L 67 94 L 73 90 L 75 90 L 87 79 L 91 73 L 91 71 L 93 69 L 95 64 L 96 56 L 97 55 L 97 43 L 96 42 L 96 38 L 94 31 L 87 19 L 75 8 L 62 2 L 58 2 L 57 1 Z\" fill=\"#116F47\" fill-rule=\"evenodd\"/></g><g transform=\"translate(36.5 960) scale(0.940311)\"><path d=\"M 1095 290 L 1096 293 L 1108 297 L 1111 297 L 1117 300 L 1127 302 L 1149 310 L 1152 310 L 1158 313 L 1168 315 L 1177 319 L 1180 319 L 1187 322 L 1193 323 L 1199 326 L 1202 326 L 1212 330 L 1215 330 L 1218 332 L 1222 332 L 1201 291 L 1199 289 L 1196 281 L 1194 279 L 1187 264 L 1185 262 L 1184 258 L 1175 243 L 1175 241 L 1172 237 L 1172 235 L 1168 229 L 1161 231 L 1146 239 L 1127 253 L 1108 272 Z M 766 158 L 766 183 L 864 183 L 865 182 L 865 159 L 864 158 Z M 249 148 L 235 132 L 216 117 L 196 107 L 190 106 L 187 104 L 183 104 L 180 102 L 175 102 L 174 101 L 172 102 L 163 117 L 153 127 L 145 133 L 135 138 L 136 139 L 167 139 L 184 144 L 197 151 L 216 169 L 225 184 L 230 198 L 231 213 L 232 214 L 231 230 L 230 231 L 229 238 L 222 254 L 213 267 L 206 273 L 204 276 L 194 283 L 176 291 L 173 291 L 168 293 L 162 293 L 161 294 L 41 294 L 40 293 L 40 213 L 39 212 L 1 212 L 0 213 L 0 332 L 1 333 L 160 333 L 161 332 L 172 332 L 176 330 L 181 330 L 185 328 L 188 328 L 197 325 L 202 322 L 206 321 L 208 319 L 210 319 L 221 312 L 230 305 L 243 292 L 254 277 L 264 256 L 264 253 L 266 250 L 266 247 L 269 238 L 269 233 L 270 232 L 270 201 L 269 200 L 268 190 L 262 171 L 259 167 L 259 165 L 255 157 L 252 154 Z M 320 60 L 319 61 L 319 330 L 320 331 L 364 331 L 364 60 Z M 7 52 L 6 53 L 6 191 L 7 192 L 29 192 L 30 191 L 30 53 L 29 52 Z M 1054 10 L 1052 11 L 1049 16 L 1047 22 L 1045 24 L 1026 62 L 1024 64 L 1013 87 L 1011 89 L 1001 110 L 999 112 L 988 135 L 986 137 L 949 210 L 947 212 L 924 258 L 922 260 L 912 281 L 910 283 L 899 306 L 891 319 L 886 329 L 886 332 L 908 316 L 914 313 L 917 310 L 920 309 L 947 291 L 971 278 L 978 273 L 1012 256 L 1014 256 L 1018 253 L 1025 251 L 1037 245 L 1042 244 L 1047 241 L 1090 227 L 1094 227 L 1103 224 L 1107 224 L 1111 222 L 1115 222 L 1116 221 L 1120 221 L 1126 219 L 1131 219 L 1132 218 L 1137 218 L 1143 216 L 1158 215 L 1159 214 L 1185 213 L 1186 212 L 1219 212 L 1218 210 L 1204 205 L 1202 203 L 1193 201 L 1190 199 L 1187 199 L 1184 197 L 1181 197 L 1173 194 L 1169 194 L 1155 190 L 1149 190 L 1146 187 L 1138 170 L 1135 166 L 1135 164 L 1133 162 L 1126 147 L 1124 145 L 1121 137 L 1119 135 L 1113 122 L 1111 120 L 1109 114 L 1107 112 L 1101 99 L 1099 97 L 1099 95 L 1097 93 L 1095 87 L 1082 64 L 1082 62 L 1074 49 L 1073 45 L 1070 41 L 1070 39 L 1068 37 L 1062 24 L 1060 22 L 1059 18 L 1057 16 L 1057 14 Z M 1053 106 L 1056 109 L 1061 120 L 1063 122 L 1095 185 L 1094 186 L 1086 186 L 1085 187 L 1071 187 L 1070 188 L 1061 188 L 1054 190 L 1048 190 L 1047 191 L 1043 191 L 1034 194 L 1030 194 L 1029 195 L 1018 197 L 1008 201 L 1005 201 L 1004 199 L 1006 197 L 1008 191 L 1010 189 L 1018 172 L 1021 168 L 1021 166 L 1023 164 L 1023 162 L 1031 149 L 1031 147 L 1033 145 L 1035 139 L 1037 137 L 1045 120 L 1047 118 L 1048 114 Z M 57 3 L 57 41 L 107 41 L 108 42 L 116 43 L 124 48 L 129 53 L 132 58 L 134 64 L 134 68 L 135 69 L 134 78 L 131 85 L 123 94 L 116 98 L 109 100 L 57 100 L 57 138 L 58 139 L 108 139 L 109 138 L 122 137 L 141 129 L 148 124 L 158 113 L 160 112 L 168 98 L 170 90 L 172 87 L 173 72 L 174 71 L 173 69 L 172 55 L 168 43 L 162 32 L 158 27 L 144 14 L 131 7 L 122 4 L 117 4 L 116 3 Z M 15 3 L 7 7 L 3 12 L 0 22 L 1 23 L 1 27 L 5 35 L 10 39 L 14 41 L 26 41 L 33 37 L 37 32 L 40 24 L 39 16 L 35 9 L 32 6 L 25 3 Z M 560 1 L 559 2 L 535 6 L 517 12 L 506 18 L 500 20 L 484 30 L 472 39 L 448 64 L 435 83 L 426 101 L 426 104 L 422 111 L 419 124 L 417 128 L 417 132 L 415 138 L 415 144 L 414 145 L 414 154 L 413 155 L 413 179 L 414 180 L 414 189 L 415 190 L 416 201 L 423 225 L 426 230 L 428 237 L 431 241 L 436 252 L 447 268 L 458 281 L 479 300 L 498 312 L 514 320 L 527 324 L 530 326 L 533 326 L 542 329 L 546 329 L 547 330 L 557 331 L 558 332 L 568 332 L 569 333 L 600 332 L 601 331 L 611 330 L 612 329 L 616 329 L 617 328 L 628 326 L 642 320 L 647 319 L 649 317 L 655 315 L 657 313 L 659 313 L 662 310 L 667 308 L 679 300 L 690 291 L 700 280 L 703 278 L 715 263 L 731 235 L 731 233 L 737 220 L 737 217 L 742 202 L 742 197 L 744 190 L 744 181 L 745 180 L 745 154 L 744 153 L 744 143 L 742 137 L 741 127 L 739 123 L 739 120 L 735 108 L 732 103 L 730 96 L 726 90 L 722 81 L 711 65 L 699 51 L 685 38 L 658 20 L 650 16 L 648 16 L 646 14 L 630 9 L 627 7 L 624 7 L 615 4 L 599 2 L 598 1 Z M 594 34 L 620 34 L 621 35 L 628 35 L 629 36 L 634 36 L 635 37 L 639 37 L 643 39 L 646 39 L 660 45 L 662 45 L 664 47 L 678 54 L 691 63 L 710 82 L 722 99 L 730 115 L 736 132 L 736 136 L 737 137 L 737 141 L 739 147 L 739 154 L 740 155 L 740 179 L 739 180 L 739 186 L 738 187 L 738 192 L 737 193 L 735 205 L 733 208 L 729 221 L 723 233 L 717 241 L 716 244 L 707 255 L 689 272 L 673 283 L 671 283 L 661 289 L 656 290 L 645 295 L 642 295 L 637 297 L 632 297 L 631 298 L 626 298 L 625 299 L 620 299 L 619 300 L 595 300 L 594 299 L 582 298 L 581 297 L 569 295 L 563 292 L 555 290 L 541 283 L 521 269 L 507 255 L 492 235 L 480 209 L 480 206 L 478 202 L 477 194 L 476 193 L 475 182 L 474 181 L 474 152 L 475 151 L 475 146 L 476 145 L 479 128 L 482 122 L 485 112 L 489 106 L 490 102 L 503 83 L 523 63 L 542 50 L 548 48 L 552 45 L 571 38 L 579 37 L 580 36 L 585 36 L 586 35 L 593 35 Z M 335 1 L 328 5 L 321 14 L 321 17 L 320 18 L 321 30 L 326 38 L 334 43 L 337 44 L 350 43 L 354 41 L 360 35 L 363 29 L 363 16 L 362 13 L 357 6 L 348 1 Z\" fill=\"#116F47\" fill-rule=\"evenodd\"/></g></svg>";
const privateHeaders={"Cache-Control":"private, no-store, max-age=0","X-Robots-Tag":"noindex, nofollow, noarchive","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff"};
// Explicitly recognize a ONE-label Pages preview hostname; unknown hosts are
// fail-closed. Never match the apex pages.dev or nested untrusted suffixes.
const isPagesPreviewHost=host=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.bioagroup\.pages\.dev$/i.test(host);
const isPreviewPrivatePath=path=>path==="/api"||path.startsWith("/api/")||path===ENTRY||path.startsWith(ENTRY+"/");
const previewStaticResponse=async context=>{
  const response=await context.next();
  const out=new Response(response.body,response);
  out.headers.set("X-Robots-Tag","noindex, nofollow, noarchive");
  out.headers.set("Referrer-Policy","no-referrer");
  out.headers.set("X-Content-Type-Options","nosniff");
  return out;
};
const secretOf=env=>typeof env.BIOA_PREVIEW_SECRET==="string"&&/^[A-Za-z0-9_-]{32,128}$/.test(env.BIOA_PREVIEW_SECRET)?env.BIOA_PREVIEW_SECRET:null;
async function macKey(s){return crypto.subtle.importKey("raw",enc.encode(s),{name:"HMAC",hash:"SHA-256"},false,["sign","verify"]);}
async function equalToken(candidate,real){
  if(typeof candidate!=="string"||!/^[A-Za-z0-9_-]{32,128}$/.test(candidate))return false;
  const [a,b]=await Promise.all([crypto.subtle.digest("SHA-256",enc.encode(candidate)),crypto.subtle.digest("SHA-256",enc.encode(real))]);
  const x=new Uint8Array(a),y=new Uint8Array(b);let n=0;for(let i=0;i<32;i++)n|=x[i]^y[i];return n===0;
}
async function makeCookie(secret,host){
  const exp=Date.now()+TTL,nonce=hex(crypto.getRandomValues(new Uint8Array(16))),k=await macKey(secret);
  const sig=hex(await crypto.subtle.sign("HMAC",k,enc.encode(host+"|"+exp+"|"+nonce)));
  return COOKIE+"="+exp+"."+nonce+"."+sig+"; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=1209600";
}
async function isOwner(request,secret,host){
  const source=(request.headers.get("Cookie")||"").match(/(?:^|;\s*)__Host-bioa_preview=([0-9a-f.]+)/);
  const m=source&&/^(\d{13})\.([0-9a-f]{32})\.([0-9a-f]{64})$/.exec(source[1]);
  if(!m)return false;
  const exp=Number(m[1]);if(exp<=Date.now()||exp>Date.now()+TTL)return false;
  return crypto.subtle.verify("HMAC",await macKey(secret),unhex(m[3]),enc.encode(host+"|"+m[1]+"|"+m[2]));
}
function maintenancePage(){
  return '<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow,noarchive"><title>Website đang hoàn thiện | Bio-A Group</title><style>'+
  '*{box-sizing:border-box}html,body{margin:0;min-height:100%}body{min-height:100vh;min-height:100svh;display:grid;place-items:center;background:#F3F0E4;color:#093D26;padding:22px;font-family:Manrope,system-ui,-apple-system,Arial,sans-serif}main{max-width:620px;width:100%;background:#FCFEF1;border:1px solid #dde6d9;border-radius:22px;padding:58px 32px;text-align:center}.logo{display:flex;justify-content:center;align-items:center}.logo svg{display:block;width:112px;max-width:40vw;height:auto}hr{width:48px;margin:28px auto;border:0;border-top:3px solid #106E45}h1{font-size:clamp(28px,5vw,42px);font-weight:600;line-height:1.3;margin:0 0 20px}p{color:#426152;font-size:16px;line-height:1.7;max-width:490px;margin:0 auto}.en{font-size:14px;opacity:.85;margin-top:16px}small{display:block;margin-top:40px;color:#688173}@media(max-width:540px){body{padding:14px}main{padding:46px 20px;border-radius:17px}}'+
  '</style></head><body><main><div class="logo">'+BIOA_MAINTENANCE_LOGO+'</div><hr><h1>Website đang được hoàn thiện</h1><p>Bio-A Group đang cập nhật nội dung và trải nghiệm để phục vụ bạn tốt hơn. Website sẽ sớm trở lại.</p><p class="en" lang="en">We are preparing a better experience. Our website will be available soon.</p><small>© Bio-A Group · All rights reserved</small></main></body></html>';
}
function locked(request,url){
  if(url.pathname==="/robots.txt")return new Response(request.method==="HEAD"?null:"User-agent: *\nDisallow: /\n",{status:200,headers:{...privateHeaders,"Content-Type":"text/plain; charset=utf-8"}});
  const html=(request.method==="GET"||request.method==="HEAD")&&((request.headers.get("Accept")||"").includes("text/html")||url.pathname==="/"||url.pathname.endsWith("/"));
  return new Response(request.method==="HEAD"?null:(html?maintenancePage():"Service temporarily unavailable"),{status:503,headers:{...privateHeaders,"Retry-After":"3600","Content-Type":html?"text/html; charset=utf-8":"text/plain; charset=utf-8"}});
}
// R27b REDIRECT-301: Cloudflare Pages does not apply a _redirects file to requests served by Functions, and this
// middleware serves every path. The build writes /_bioa-redirects.json (path -> target of every static redirect page:
// D11 legacy slugs, Careers slugs, retired Blog index pages); the redirect is answered here as a real HTTP 301. The
// static meta-refresh pages stay in the build as a fallback. No ASSETS binding (unit tests) = no redirect map.
let redirectMap=null;
async function redirectTarget(context,url){
  const assets=context.env&&context.env.ASSETS;
  if(!assets||typeof assets.fetch!=="function")return null;
  if(!redirectMap)redirectMap=assets.fetch(new Request(new URL("/_bioa-redirects.json",url).toString())).then(r=>r.ok?r.json():{}).catch(()=>({}));
  const map=await redirectMap;
  const path=url.pathname.endsWith("/")?url.pathname:url.pathname+"/";
  const to=Object.prototype.hasOwnProperty.call(map,path)?map[path]:null;
  return typeof to==="string"&&to.startsWith("/")&&!to.startsWith("//")?to+url.search:null;
}
const redirect301=(to,extra={})=>new Response(null,{status:301,headers:{"Location":to,"Cache-Control":"public, max-age=3600",...extra}});

// Language defaults apply only to a visitor opening the home URL in a browser.
// Both language URLs stay crawlable and links within the site keep their destination.
async function homeLanguageRedirect(request, url, extra = {}) {
  const { headers } = request;
  if (url.pathname !== "/" || request.method !== "GET"
    || headers.get("Sec-Fetch-Mode") !== "navigate"
    || headers.get("Sec-Fetch-Dest") !== "document"
    || headers.get("Sec-Fetch-User") !== "?1"
    || headers.get("Sec-Fetch-Site") === "same-origin"
    || /prefetch/i.test((headers.get("Sec-Purpose") || "") + " " + (headers.get("Purpose") || ""))) {
    return null;
  }
  const country = request.cf?.country;
  const preferred = (headers.get("Cookie") || "").match(/(?:^|;\s*)__Host-bioa_lang=(vi|en)(?=;|$)/)?.[1];
  const english = preferred ? preferred === "en" : country !== "VN" && PUBLIC_COUNTRIES.has(country);
  if (!english || await isGoogleSearchCrawler(request)) return null;
  return new Response(null, {
    status: 302,
    headers: { Location: "/en/" + url.search, "Cache-Control": "private, no-store", ...extra }
  });
}

function privateNoStore(response) {
  const out = new Response(response.body, response);
  out.headers.set("Cache-Control", "private, no-store");
  return out;
}

export async function onRequest(context){
  const {request,env}=context,url=new URL(request.url);
  const host=url.hostname.toLowerCase();

  // Preserve private production while allowing each hashed/branch Preview URL
  // to be viewed without an owner token. Never expose lead/config APIs on a
  // public preview: deployment config/bindings can differ by environment.
  // R26 PROD-HASH-GATE: a PRODUCTION deployment is also reachable at its own <hash>.bioagroup.pages.dev URL and
  // runs with the Production environment. When that environment says BIOA_DEPLOY_ENV=production, the hash URL
  // gets the same maintenance gate as bioagroup.vn (owner cookie per host). Preview deployments (Preview
  // environment, no BIOA_DEPLOY_ENV) stay public static previews exactly as before.
  const productionDeployment=String(env.BIOA_DEPLOY_ENV||"").trim().toLowerCase()==="production";
  // R27 F04 WWW-APEX: www.bioagroup.vn is attached to the Pages project only so it can answer (an unregistered proxied
  // www record returned Cloudflare 522). In the Production environment every www request goes to the apex with path
  // and query kept, before any other handling, so www can never become a way around the apex maintenance gate.
  // Without BIOA_DEPLOY_ENV=production, www stays a protected exact host as before.
  if(productionDeployment&&host==="www.bioagroup.vn")return new Response(null,{status:301,headers:{"Location":"https://bioagroup.vn"+url.pathname+url.search,"Cache-Control":"public, max-age=3600","X-Robots-Tag":"noindex, nofollow, noarchive"}});
  if(isPagesPreviewHost(host)&&!productionDeployment){
    if(url.pathname==="/robots.txt")return locked(request,url);
    if(isPreviewPrivatePath(url.pathname) || !["GET","HEAD"].includes(request.method))
      return locked(request,url);
    const previewTo=await redirectTarget(context,url);
    if(previewTo)return redirect301(previewTo,{"X-Robots-Tag":"noindex, nofollow, noarchive"});
    if (url.pathname === "/") {
      const language = await homeLanguageRedirect(request, url, { "X-Robots-Tag": "noindex, nofollow, noarchive" });
      return language || privateNoStore(await previewStaticResponse(context));
    }
    return previewStaticResponse(context);
  }

  // Existing explicit owner publishing switch still applies to Production.
  // With BIOA_SITE_MODE=maintenance (or unset), exact hosts remain private.
  if(String(env.BIOA_SITE_MODE||"").trim().toLowerCase()==="public"){
    // Cloudflare supplies this country at the edge. A request header is not a country override.
    const outside = !PUBLIC_COUNTRIES.has(request.cf?.country);
    const readOnly = request.method === "GET" || request.method === "HEAD";
    const crawlerAllowed = outside && host === "bioagroup.vn" && readOnly
      && CRAWL_PATH.test(url.pathname) && !/^\/api(?:\/|$)/i.test(url.pathname)
      && await isGoogleSearchCrawler(request);
    if (outside && !crawlerAllowed) {
      const message = /^\/en(?:\/|$)/.test(url.pathname)
        ? "This website is available only in Southeast Asia."
        : "Website chỉ phục vụ truy cập tại Đông Nam Á.";
      return new Response(request.method === "HEAD" ? null : message, {
        status: 403,
        headers: { ...privateHeaders, "Content-Type": "text/plain; charset=utf-8" }
      });
    }
    const publicTo = readOnly ? await redirectTarget(context,url) : null;
    if (publicTo) {
      const response = redirect301(publicTo);
      return crawlerAllowed ? privateNoStore(response) : response;
    }
    if (!crawlerAllowed && url.pathname === "/") {
      const language = await homeLanguageRedirect(request, url);
      if (language) return language;
    }
    const response = await context.next();
    return crawlerAllowed || url.pathname === "/" ? privateNoStore(response) : response;
  }
  const secret=secretOf(env);
  if(url.pathname===ENTRY+"/exit")return new Response(null,{status:303,headers:{...privateHeaders,"Location":"/","Set-Cookie":COOKIE+"=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0"}});
  if(url.pathname===ENTRY){
    if(request.method!=="GET"||!secret||!await equalToken(url.searchParams.get("key"),secret))return locked(request,url);
    return new Response(null,{status:303,headers:{...privateHeaders,"Location":"/","Set-Cookie":await makeCookie(secret,host)}});
  }
  if(!secret||!await isOwner(request,secret,host))return locked(request,url);
  const ownerTo=["GET","HEAD"].includes(request.method)?await redirectTarget(context,url):null;
  if(ownerTo)return redirect301(ownerTo,{...privateHeaders});
  const response=await context.next(),out=new Response(response.body,response);
  out.headers.set("Cache-Control","private, no-store, max-age=0");
  out.headers.set("X-Robots-Tag","noindex, nofollow, noarchive");
  out.headers.set("Referrer-Policy","no-referrer");
  return out;
}
