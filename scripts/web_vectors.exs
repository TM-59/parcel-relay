# Writes web/vectors.json: the Elixir game's state after every command of fixed scripts and seeds.
# The static browser version (web/rules.mjs) re-implements the rules in JavaScript;
# `node --test web/rules.test.mjs` replays the same scripts, and test/web_vectors_test.exs checks
# that the file still matches the Elixir module, so the two cannot drift apart.
defmodule ParcelRelay.WebVectors do
  @commands ["1", "2", "1s", "2s", "t", "t", "x"]
  @seeds 59..64
  @scripts 8
  @steps 16

  def script(seed, n) do
    for i <- 0..(@steps - 1),
        do: Enum.at(@commands, rem(seed * 3 + n * 5 + i * (n + 2), length(@commands)))
  end

  defp state(game) do
    couriers =
      for id <- game.workers do
        {left, route} = GenServer.call(ParcelRelay.worker(game, id), :position)
        [left, Atom.to_string(route)]
      end

    %{
      "ticks" => game.ticks,
      "delivered" => game.delivered,
      "lost" => game.lost,
      "status" => Atom.to_string(ParcelRelay.status(game)),
      "notice" => game.notice,
      "couriers" => couriers
    }
  end

  defp run(seed, commands) do
    game = ParcelRelay.start(seed)

    try do
      {states, game} =
        Enum.map_reduce(commands, game, fn command, g ->
          next = ParcelRelay.act(g, command)
          {state(next), next}
        end)

      r = ParcelRelay.result(game)

      %{
        "seed" => seed,
        "closures" => game.closures,
        "commands" => commands,
        "states" => states,
        "result" => %{
          "delivered" => r.delivered,
          "lost" => r.lost,
          "late" => r.late,
          "shortfall" => r.shortfall,
          "failures" => r.failures
        }
      }
    after
      ParcelRelay.stop(game)
    end
  end

  # Two hand-written scripts per seed: all safe routes (a win by tick 6) and short routes into the closures.
  @fixed [
    ["1", "2", "t", "t", "t", "1", "2", "t", "t", "t", "t"],
    ["1s", "2s", "t", "t", "1s", "2s", "t", "t", "1s", "2s", "t", "t", "t", "t", "t"]
  ]

  def runs do
    for seed <- @seeds,
        commands <- Enum.map(0..(@scripts - 1), &script(seed, &1)) ++ @fixed,
        do: run(seed, commands)
  end

  def encode(value) when is_map(value) do
    body =
      value
      |> Enum.sort()
      |> Enum.map_join(",", fn {k, v} -> encode(k) <> ":" <> encode(v) end)

    "{" <> body <> "}"
  end

  def encode(value) when is_list(value), do: "[" <> Enum.map_join(value, ",", &encode/1) <> "]"
  def encode(value) when is_integer(value), do: Integer.to_string(value)

  def encode(value) when is_binary(value) do
    "\"" <> String.replace(value, ["\\", "\""], fn c -> "\\" <> c end) <> "\""
  end

  def render, do: "[\n" <> Enum.map_join(runs(), ",\n", &encode/1) <> "\n]\n"
end

if System.get_env("WEB_VECTORS_WRITE") == "1" do
  path = Path.join([__DIR__, "..", "web", "vectors.json"])
  File.write!(path, ParcelRelay.WebVectors.render())
  IO.puts("wrote vectors.json: #{length(ParcelRelay.WebVectors.runs())} runs")
end
