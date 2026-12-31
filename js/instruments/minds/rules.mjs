/* One problem, different minds: an invented harbour, four remedies and five people who look at the same quay.
   Each of them can set some remedies aside, and none of them can settle the matter alone. */
export const COMPLAINT = 'The last ferry to the island leaves late, three nights out of four. The harbour office wants an answer tonight.';
export const REMEDIES = {
  boat: { name: 'Buy a faster boat' },
  strict: { name: 'Leave on time, whoever is missing' },
  cancel: { name: 'Cancel the last sailing' },
  move: { name: 'Move the sailing fifteen minutes later' },
};
export const MINDS = {
  engineer: { name: 'The engineer', asks: 'What is actually late?', sees: 'The crossing takes 22 minutes, as it always has. On every late night the engine was warm and the boat was ready. It was waiting.', against: { boat: 'The boat is not the slow part.' }, alone: 'Nothing is broken, so there is nothing to do.', misses: 'Why anybody would wait.' },
  guardian: { name: 'The guardian', asks: 'What goes wrong when we hurry?', sees: 'Boarding ends with a count of the passengers. On two nights this winter it was skipped, because people came running at the last moment.', against: { strict: 'A hard cut-off brings more running, and the count is the first thing to go.' }, alone: 'Close the gate early, and keep it closed.', misses: 'What a closed gate means for those outside it.' },
  trader: { name: 'The trader', asks: 'What is it worth, and to whom?', sees: 'The last sailing carries eleven people and loses money. Seven of them also take the full-price morning boat, because they know that they can get home.', against: { cancel: 'It would save the cost of the evening and lose the income of the morning.' }, alone: 'Keep it running and stop asking questions.', misses: 'That a crew is quietly paying for it with its evenings.' },
  neighbour: { name: 'The neighbour', asks: 'Who is standing on the quay?', sees: 'The late shift from the care home. Their bus arrives four minutes after the sailing time. The crew has been waiting for them all winter, and has told nobody.', against: { strict: 'It would leave the night nurses on the quay.', cancel: 'They would have no way home at all.' }, alone: 'Let the crew go on being kind.', misses: 'That a kindness nobody knows about cannot be planned for.' },
  student: { name: 'The student of its past', asks: 'Have we been here before?', sees: 'Eleven years ago the sailing was moved for the same bus. It worked, until the bus company changed its timetable and told nobody at the harbour.', against: {}, alone: 'Do what worked last time.', misses: 'That what worked last time also stopped working.' },
};
/** What the minds visited so far say against each remedy. */
export const objections = (visited, remedy) => visited.filter(m => MINDS[m].against[remedy]).map(m => ({ mind: m, text: MINDS[m].against[remedy] }));
export const standing = visited => Object.keys(REMEDIES).filter(r => !objections(visited, r).length);
/** What you could not have known when you chose. */
export const unseen = (visited, remedy) => objections(Object.keys(MINDS).filter(m => !visited.includes(m)), remedy);
