## Krok 3 — co zrobiłem/am i dlaczego

Wybrałem formularz do ręcznego dodawania wiadomości, który wywołuje `/api/classify` i wstawia wynik na górę kolejki. To zamknięcie pełnej pętli produktu — operator może wkleić wiadomość od klienta, zobaczyć klasyfikację AI i od razu ją zatwierdzić lub edytować, bez żadnego zewnętrznego narzędzia. Przy okazji dodałem pasek statystyk (oczekujące / zatwierdzone / odrzucone), bo to informacja, którą operator widzi jako pierwszą przy każdym otwarciu panelu.

## AI — jak używałem/am narzędzi

- Narzędzia: Amazon Q Developer (plugin do VS Code / IDE)
- Prompt który zadziałał najlepiej: *"Implement `src/app/api/classify/route.ts`. Use `response_format: { type: 'json_object' }` so the model always returns valid JSON. The system prompt should instruct the model to classify into Polish categories matching the types file, set priority based on category (reklamacja → high, zamówienie → medium/high, pytanie → medium, spam → low), write draft_reply in Polish matching the company tone, and return confidence 0–1."*
- Gdzie AI się pomylił/a i co poprawiłem/am ręcznie: W pierwszej wersji promptu systemowego AI użył angielskich nazw kategorii (`order`, `complaint`) zamiast polskich z `types/index.ts` (`zamówienie`, `reklamacja`). Zauważyłem to porównując wyjście z typami — poprawiłem prompt, żeby explicite wymieniał polskie wartości.
- Szacowany udział AI w kodzie: 85% wygenerowane, 15% napisane / poprawione ręcznie (głównie prompt systemowy i logika edit+approve w jednym kliknięciu)
