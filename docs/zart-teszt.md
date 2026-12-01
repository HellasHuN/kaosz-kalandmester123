# Zárt teszt

Külön tesztelői ág. A Vercel Routing Middleware a KAOSZ_TEST_ACCESS_PASSWORD szerveroldali környezeti változóval ellenőrzi a közös jelszót. A jelszó hiányában zárt állapot (503). A 12 órás, aláírt, HTTPS/HttpOnly munkamenet nem tárolja a jelszót. A védelem minden útvonalra kiterjed. Az offline program nem változik. A projekt Vercel Authentication védelmét meg kell őrizni; a zárt tesztelői ágra külön megosztási hozzáférés adható. A jelszót és a megosztási titkot soha ne commitold.
