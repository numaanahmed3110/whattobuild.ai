# APIs

## POST /api/chat

Input:
message
sessionId

Output:
response
profile
nextQuestion

---

## POST /api/profile

Input:
conversation

Output:
profile

---

## POST /api/problems

Input:
profile

Output:
problemClusters

---

## POST /api/opportunities

Input:
problems

Output:
opportunities

---

## POST /api/report

Input:
session

Output:
finalReport