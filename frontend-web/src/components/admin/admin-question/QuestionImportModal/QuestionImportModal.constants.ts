const CSV_HEADER =
  "type,questionText,tags,shuffle,multiSelect,options,isCorrect,pairs,blanks,answer,additionalAcceptedAnswers,caseSensitive,allowTrim,items";

const CSV_ROWS = [
  'MCQ,"What is 2 + 2?",,true,false,"[{""text"":""3"",""isCorrect"":false},{""text"":""4"",""isCorrect"":true},{""text"":""5"",""isCorrect"":false}]",,,,,,,,',
  "TRUE_FALSE,The Earth is flat.,,true,,,false,,,,,,,",
  'MATCH,"Match the person to the book.",,true,,,,"[{""left"":""Moses"",""right"":""Exodus""},{""left"":""David"",""right"":""Psalms""},{""left"":""Solomon"",""right"":""Proverbs""}]",,,,,,',
  'FILL_BLANK,"Jesus said: I am the {Blank1} and the {Blank2} .",,true,,,,,"[{""name"":""{Blank1}"",""options"":[{""text"":""way"",""isCorrect"":true},{""text"":""path"",""isCorrect"":false}]},{""name"":""{Blank2}"",""options"":[{""text"":""life"",""isCorrect"":true},{""text"":""light"",""isCorrect"":false}]}]",,,,,',
  "ONE_WORD,Who built the ark?,,true,,,,,,Noah,,false,true,",
  'ONE_WORD,Who became queen in Persia?,,true,,,,,,Esther,"[""Queen Esther"",""Hadassah""]",false,true,',
  'ORDER,"Order the first three books of the Bible.",,true,,,,,,,,,,"[{""text"":""Genesis"",""order"":0},{""text"":""Exodus"",""order"":1},{""text"":""Leviticus"",""order"":2}]"',
];

export const SAMPLE_QUESTION_CSV = [CSV_HEADER, ...CSV_ROWS].join("\n");
