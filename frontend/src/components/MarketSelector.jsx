
export default function MarketSelector({
  options,
  selection,
  setSelection,
}) {
  const groups = options?.eligible_groups || [];

  const items = [...new Set(
    groups.map((g) => g.item)
  )];

  const markets = [...new Set(
    groups
      .filter((g) => g.item === selection.item)
      .map((g) => g.market)
  )];

  const types = [...new Set(
    groups
      .filter(
        (g) =>
          g.item === selection.item &&
          g.market === selection.market
      )
      .map((g) => g.type)
  )];

  const changeItem = (item) => {
    const group = groups.find(
      (g) => g.item === item
    );

    if (group) {
      setSelection({
        item: group.item,
        market: group.market,
        type: group.type,
      });
    }
  };

  const changeMarket = (market) => {
    const group = groups.find(
      (g) =>
        g.item === selection.item &&
        g.market === market
    );

    if (group) {
      setSelection({
        ...selection,
        market,
        type: group.type,
      });
    }
  };

  return (
    <div className="form-grid">
      <div className="form-field">
        <label>Vegetable</label>

        <select
          value={selection.item}
          onChange={(e) => changeItem(e.target.value)}
        >
          {items.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
      </div>

      <div className="form-field">
        <label>Market</label>

        <select
          value={selection.market}
          onChange={(e) => changeMarket(e.target.value)}
        >
          {markets.map((market) => (
            <option key={market}>{market}</option>
          ))}
        </select>
      </div>

      <div className="form-field">
        <label>Price Type</label>

        <select
          value={selection.type}
          onChange={(e) =>
            setSelection({
              ...selection,
              type: e.target.value,
            })
          }
        >
          {types.map((type) => (
            <option key={type}>{type}</option>
          ))}
        </select>
      </div>
    </div>
  );
}
