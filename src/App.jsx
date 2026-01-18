import { useEffect, useMemo, useState } from 'react';
import './index.css';

const stripHtml = (html) => {
  if (!html) return '';
  const doc = new DOMParser().parseFromString(String(html), 'text/html');
  return (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
};

const parseQuizXml = (xmlText) => {
  const doc = new DOMParser().parseFromString(xmlText, 'application/xml');
  if (doc.querySelector('parsererror')) throw new Error('XML не парсится (parsererror)');

  const out = [];
  const questions = Array.from(doc.querySelectorAll('quiz > question'));
  let currentCategory = '';

  for (const q of questions) {
    const type = q.getAttribute('type') || 'unknown';

    if (type === 'category') {
      currentCategory = stripHtml(q.querySelector('category > text')?.textContent || '');
      continue;
    }

    const name = stripHtml(q.querySelector('name > text')?.textContent || '');
    const questionText = stripHtml(q.querySelector('questiontext > text')?.textContent || '');

    const hintHtml = q.querySelector('graderinfo > text')?.textContent || '';
    const hint = stripHtml(hintHtml);

    const item = {
      type,
      category: currentCategory,
      name,
      questionText: questionText || name || '(без текста)',
      hint,
      answers: [],
      matching: [],
      ordering: [],
    };

    if (type === 'multichoice' || type === 'shortanswer') {
      item.answers = Array.from(q.querySelectorAll('answer')).map((a) => {
        const fraction = Number(a.getAttribute('fraction') || '0');
        const text = stripHtml(a.querySelector('text')?.textContent || a.textContent || '');
        return { text, correct: fraction > 0 };
      });
    }

    if (type === 'matching') {
      item.matching = Array.from(q.querySelectorAll('subquestion'))
        .map((sq) => {
          const left = stripHtml(sq.querySelector('text')?.textContent || '');
          const right = stripHtml(sq.querySelector('answer > text')?.textContent || '');
          return { left, right };
        })
        .filter((p) => p.left || p.right);
    }

    if (type === 'ordering') {
      item.ordering = Array.from(q.querySelectorAll('answer'))
        .map((a) => {
          const pos = Number(a.getAttribute('fraction') || '0');
          const text = stripHtml(a.querySelector('text')?.textContent || a.textContent || '');
          return { pos, text };
        })
        .sort((a, b) => a.pos - b.pos);
    }

    out.push(item);
  }

  return out;
};

const letters = 'abcdefghijklmnopqrstuvwxyz';

export default function App() {
  const [xmlText, setXmlText] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const url = new URL('./answer.xml', import.meta.url);
    fetch(url)
      .then((r) => r.text())
      .then((t) => setXmlText(t))
      .catch(() => setError('Не удалось загрузить answer.xml. Проверь, что файл лежит в src/'));
  }, []);

  const items = useMemo(() => {
    if (!xmlText) return [];
    try {
      setError('');
      return parseQuizXml(xmlText);
    } catch (e) {
      setError(e?.message || 'Ошибка парсинга XML');
      return [];
    }
  }, [xmlText]);

  const jump = (n) => {
    const el = document.getElementById(`q-${n}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="mdlPage">
      <div className="mdlTop">
        <div className="mdlTop__left">Электронное обучение ИРНИТУ</div>
        <div className="mdlTop__right">
          <span className="mdlTop__link">Справка</span>
          <span className="mdlTop__link">Открытые курсы</span>
          <span className="mdlTop__link">Расписание занятий</span>
        </div>
      </div>

      <div className="mdlWrap">
        <div className="mdlHeader">
          <div className="mdlHeader__title">Проектирование АСОИУ</div>
          <div className="mdlHeader__crumbs">
            В начало / Мои курсы / … / <span className="mdlMuted">ТЕСТ</span>
          </div>
        </div>

        <div className="mdlGrid">
          <aside className="mdlSide">
            <div className="mdlCard">
              <div className="mdlCard__title">Навигация по тесту</div>

              <div className="mdlNavGrid">
                {Array.from({ length: 10 }).map((_, i) => (
                  <div key={i} className="mdlNavBtn mdlNavBtn--fake">
                    {i + 1}
                  </div>
                ))}
              </div>





              <a className="mdlSideLink" href="#!" onClick={(e) => e.preventDefault()}>
                Закончить попытку...
              </a>

              <div className="mdlSideHint">Ctrl+F ищет по вопросам/ответам справа</div>
            </div>
          </aside>

          <main className="mdlMain">
            {error ? <div className="mdlError">{error}</div> : null}

            {items.map((q, i) => {
              const num = i + 1;
              const useHint = num >= 120 && num <= 161 && q.hint;

              return (
                <section key={i} id={`q-${num}`} className="mdlQRow">
                  <div className="mdlQSide">
                    <div className="mdlQSide__box">
                      <h3 className="mdlQNo">
                        Вопрос <span className="mdlQNo__num">{num}</span>
                      </h3>

                      <div className="mdlQSide__meta">Пока нет ответа</div>
                      <div className="mdlQSide__meta">Балл: 1,00</div>
                    </div>
                  </div>

                  <div className="mdlQMain">
                    <div className="mdlQMain__bar">
                      <div className="mdlQMain__title">{q.questionText}</div>
                      <div className="mdlQMain__type">{q.type}</div>
                    </div>

                    <div className="mdlQMain__body">
                      {q.type === 'multichoice' ? (
                        <div className="mdlPrompt">Выберите один ответ:</div>
                      ) : q.type === 'shortanswer' ? (
                        <div className="mdlPrompt">Ответ:</div>
                      ) : null}

                      {useHint ? (
                        <div className="mdlHint">
                          <div className="mdlHint__title">Подсказка</div>
                          <div className="mdlHint__text">{q.hint}</div>
                        </div>
                      ) : (
                        <>
                          {q.answers?.length ? (
                            <div className="mdlAnswers">
                              {q.answers.map((a, idx) => (
                                <div key={idx} className={`mdlAnswer ${a.correct ? 'mdlAnswer--ok' : ''}`}>
                                  <span className={`mdlState ${a.correct ? 'mdlState--ok' : ''}`}>{a.correct ? '✓' : ''}</span>
                                  <span className="mdlRadio" />
                                  <span className="mdlLetter">{letters[idx] || '?' }.</span>
                                  <span className="mdlAnswerText">{a.text}</span>
                                </div>

                              ))}
                            </div>
                          ) : null}

                          {q.matching?.length ? (
                            <div className="mdlMatch">
                              {q.matching.map((p, idx) => (
                                <div key={idx} className="mdlMatchRow">
                                  <div className="mdlMatchLeft">{p.left || '—'}</div>
                                  <div className="mdlMatchRight">{p.right || '—'}</div>
                                </div>
                              ))}
                            </div>
                          ) : null}

                          {q.ordering?.length ? (
                            <ol className="mdlOrder">
                              {q.ordering.map((s, idx) => (
                                <li key={idx}>{s.text}</li>
                              ))}
                            </ol>
                          ) : null}
                        </>
                      )}
                    </div>
                  </div>
                </section>
              );
            })}
          </main>
        </div>
      </div>
    </div>
  );
}
