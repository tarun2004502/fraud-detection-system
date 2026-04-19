Write-Host "====== TEST 1: Legitimate ======" -ForegroundColor Green
curl -X POST http://localhost:5000/api/transactions/analyze -H "Content-Type: application/json" -d '{"amount":100,"merchant":"Walmart","category":"Groceries","location":"NYC","userId":"user789"}'

Write-Host "`n====== TEST 2: Suspicious ======" -ForegroundColor Red
curl -X POST http://localhost:5000/api/transactions/analyze -H "Content-Type: application/json" -d '{"amount":25000,"merchant":"Electronics","category":"Tech","location":"NYC","userId":"user789"}'

Write-Host "`n====== TEST 3: Luxury ======" -ForegroundColor Yellow
curl -X POST http://localhost:5000/api/transactions/analyze -H "Content-Type: application/json" -d '{"amount":50000,"merchant":"Gucci","category":"Jewelry","location":"Dubai","userId":"user456"}'

Write-Host "`n====== TEST 4: All Transactions ======" -ForegroundColor Blue
curl http://localhost:5000/api/transactions
