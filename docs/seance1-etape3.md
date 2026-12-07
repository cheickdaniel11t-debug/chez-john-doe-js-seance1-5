Étape 3 : Prévoir, puis vérifier
Fichier : seance-1/portee.js. Après avoir lancé node seance-1/portee.js, cochez la colonne « Juste ? ».
N°	Ma prévision	Pourquoi	
1	Chez John Doe	La fonction est dans le même bloc que restaurant, elle y a accès.	


2	Erreur : total is not defined	total est locale à calculer(), elle n'existe pas à l'extérieur.	


3	Abidjan	Portée lexicale : afficherVille() utilise la ville du lieu où elle est écrite, pas celle de livrer().


4	Erreur : message is not defined	const message est limitée au bloc du if, donc invisible après l'accolade.


5	Bissap puis Garba	La boisson interne masque celle du bloc externe (shadowing), qui reste inchangée.	


6	Erreur : Cannot access 'quantite' before initialization	let est en zone morte temporelle avant sa déclaration.	

7	10	interieure() lit n de extérieure() par fermeture : 5 × 2.	


8	var : 4 (×3), puis let : 1, let : 2, let : 3	var partage une seule i (valant 4 à l'exécution des times), alors que let crée une j par tour de boucle.	


Note : le code 8 s'affiche en dernier, car les setTimeout sont asynchrones.
