function move(items, index, direction) {
  const nextIndex = index + direction;
  if (nextIndex < 0 || nextIndex >= items.length) return items;
  const next = [...items];
  [next[index], next[nextIndex]] = [next[nextIndex], next[index]];
  return next;
}

export default function SyllabusEditor({ value, onChange, disabled = false }) {
  function updateUnit(unitIndex, update) {
    onChange({
      ...value,
      units: value.units.map((unit, index) => index === unitIndex
        ? { ...unit, ...update }
        : unit),
    });
  }

  function updateTopic(unitIndex, topicIndex, update) {
    const unit = value.units[unitIndex];
    updateUnit(unitIndex, {
      topics: unit.topics.map((topic, index) => index === topicIndex
        ? { ...topic, ...update }
        : topic),
    });
  }

  function updateSubtopic(unitIndex, topicIndex, subtopicIndex, title) {
    const topic = value.units[unitIndex].topics[topicIndex];
    updateTopic(unitIndex, topicIndex, {
      subtopics: topic.subtopics.map((subtopic, index) => index === subtopicIndex
        ? { title }
        : subtopic),
    });
  }

  return (
    <div className="syllabus-editor">
      <label className="field">
        Course description
        <textarea
          rows="3"
          value={value.courseDescription ?? ""}
          disabled={disabled}
          onChange={(event) => onChange({
            ...value,
            courseDescription: event.target.value || null,
          })}
          placeholder="Add a short course description, if available"
        />
      </label>

      <div className="editor-heading">
        <h3>Units and topics</h3>
        <button
          className="button button-small button-secondary"
          type="button"
          disabled={disabled}
          onClick={() => onChange({
            ...value,
            units: [...value.units, { title: "", topics: [] }],
          })}
        >
          Add unit
        </button>
      </div>

      {!value.units.length && <p className="muted">No units added yet.</p>}

      {value.units.map((unit, unitIndex) => (
        <div className="unit-editor" key={unitIndex}>
          <div className="editor-row">
            <label className="field grow">
              Unit / module
              <input
                value={unit.title}
                disabled={disabled}
                onChange={(event) => updateUnit(unitIndex, { title: event.target.value })}
              />
            </label>
            <div className="icon-actions">
              <button
                className="icon-button"
                type="button"
                aria-label="Move unit up"
                disabled={disabled || unitIndex === 0}
                onClick={() => onChange({ ...value, units: move(value.units, unitIndex, -1) })}
              >↑</button>
              <button
                className="icon-button"
                type="button"
                aria-label="Move unit down"
                disabled={disabled || unitIndex === value.units.length - 1}
                onClick={() => onChange({ ...value, units: move(value.units, unitIndex, 1) })}
              >↓</button>
              <button
                className="icon-button danger-text"
                type="button"
                aria-label="Delete unit"
                disabled={disabled}
                onClick={() => onChange({
                  ...value,
                  units: value.units.filter((_, index) => index !== unitIndex),
                })}
              >×</button>
            </div>
          </div>

          <div className="topic-list">
            {unit.topics.map((topic, topicIndex) => (
              <div className="topic-editor" key={topicIndex}>
                <div className="editor-row">
                  <label className="field grow">
                    Topic
                    <input
                      value={topic.title}
                      disabled={disabled}
                      onChange={(event) => updateTopic(unitIndex, topicIndex, {
                        title: event.target.value,
                      })}
                    />
                  </label>
                  <div className="icon-actions">
                    <button
                      className="icon-button"
                      type="button"
                      aria-label="Move topic up"
                      disabled={disabled || topicIndex === 0}
                      onClick={() => updateUnit(unitIndex, {
                        topics: move(unit.topics, topicIndex, -1),
                      })}
                    >↑</button>
                    <button
                      className="icon-button"
                      type="button"
                      aria-label="Move topic down"
                      disabled={disabled || topicIndex === unit.topics.length - 1}
                      onClick={() => updateUnit(unitIndex, {
                        topics: move(unit.topics, topicIndex, 1),
                      })}
                    >↓</button>
                    <button
                      className="icon-button danger-text"
                      type="button"
                      aria-label="Delete topic"
                      disabled={disabled}
                      onClick={() => updateUnit(unitIndex, {
                        topics: unit.topics.filter((_, index) => index !== topicIndex),
                      })}
                    >×</button>
                  </div>
                </div>

                {topic.subtopics.map((subtopic, subtopicIndex) => (
                  <div className="editor-row subtopic-row" key={subtopicIndex}>
                    <label className="field grow">
                      Subtopic
                      <input
                        value={subtopic.title}
                        disabled={disabled}
                        onChange={(event) => updateSubtopic(
                          unitIndex,
                          topicIndex,
                          subtopicIndex,
                          event.target.value,
                        )}
                      />
                    </label>
                    <div className="icon-actions">
                      <button
                        className="icon-button"
                        type="button"
                        aria-label="Move subtopic up"
                        disabled={disabled || subtopicIndex === 0}
                        onClick={() => updateTopic(unitIndex, topicIndex, {
                          subtopics: move(topic.subtopics, subtopicIndex, -1),
                        })}
                      >↑</button>
                      <button
                        className="icon-button"
                        type="button"
                        aria-label="Move subtopic down"
                        disabled={disabled || subtopicIndex === topic.subtopics.length - 1}
                        onClick={() => updateTopic(unitIndex, topicIndex, {
                          subtopics: move(topic.subtopics, subtopicIndex, 1),
                        })}
                      >↓</button>
                      <button
                        className="icon-button danger-text"
                        type="button"
                        aria-label="Delete subtopic"
                        disabled={disabled}
                        onClick={() => updateTopic(unitIndex, topicIndex, {
                          subtopics: topic.subtopics.filter((_, index) => index !== subtopicIndex),
                        })}
                      >×</button>
                    </div>
                  </div>
                ))}

                <button
                  className="text-button"
                  type="button"
                  disabled={disabled}
                  onClick={() => updateTopic(unitIndex, topicIndex, {
                    subtopics: [...topic.subtopics, { title: "" }],
                  })}
                >
                  + Add subtopic
                </button>
              </div>
            ))}
          </div>

          <button
            className="text-button"
            type="button"
            disabled={disabled}
            onClick={() => updateUnit(unitIndex, {
              topics: [...unit.topics, { title: "", subtopics: [] }],
            })}
          >
            + Add topic
          </button>
        </div>
      ))}
    </div>
  );
}
