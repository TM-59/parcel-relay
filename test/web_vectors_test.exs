defmodule ParcelRelayWebVectorsTest do
  use ExUnit.Case

  @root Path.expand("..", __DIR__)
  Code.require_file(Path.join(@root, "scripts/web_vectors.exs"))

  test "REQ-web the browser version's vectors match the Elixir game" do
    assert File.read!(Path.join(@root, "web/vectors.json")) == ParcelRelay.WebVectors.render()
  end
end
