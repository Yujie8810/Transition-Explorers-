begin;

alter table public.questions
  drop constraint questions_topic_check,
  add constraint questions_topic_check
    check (char_length(trim(topic)) between 1 and 60 and topic ~ '[^[:space:]]');

commit;
