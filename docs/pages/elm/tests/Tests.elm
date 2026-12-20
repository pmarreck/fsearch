module Tests exposing (suite)

import Expect
import Json.Encode as E
import Search exposing (Outcome(..))
import Test exposing (Test, describe, test)


suite : Test
suite =
    let
        answer : Int -> E.Value -> E.Value
        answer id matches =
            E.object [ ( "id", E.int id ), ( "matches", matches ) ]

        previous : Outcome
        previous =
            Found [ "/demo/a", "/demo/b" ]
    in
    describe "Search snapshots"
        [ test "a short result replaces all old lines" <|
            \_ ->
                Search.receive 2 previous (answer 2 (E.list E.string []))
                    |> Search.lines
                    |> Expect.equal [ "0 matches." ]
        , test "an old response cannot overwrite a newer one" <|
            \_ ->
                Search.receive 3 previous (answer 2 (E.list E.string []))
                    |> Expect.equal previous
        , test "an error replaces results" <|
            \_ ->
                Search.receive 2 previous (E.object [ ( "id", E.int 2 ), ( "error", E.string "Invalid" ) ])
                    |> Search.lines
                    |> Expect.equal [ "Invalid" ]
        , test "malformed messages cannot look successful" <|
            \_ ->
                [ E.null, E.object [], answer 2 E.null, answer 2 (E.int 1) ]
                    |> List.map (Search.receive 2 previous)
                    |> Expect.equal (List.repeat 4 (Failed "Invalid search response."))
        , test "show the first four results and the real count" <|
            \_ ->
                Search.lines (Found [ "a", "b", "c", "d", "e" ])
                    |> Expect.equal [ "a", "b", "c", "d", "5 matches (first 4 shown)" ]
        ]
