module Search exposing (Outcome(..), lines, receive)

import Json.Decode as D


type Outcome
    = Running
    | Found (List String)
    | Failed String


receive : Int -> Outcome -> D.Value -> Outcome
receive current previous raw =
    case D.decodeValue (D.field "id" D.int) raw of
        Ok id ->
            if id /= current then
                previous

            else
                D.decodeValue
                    (D.oneOf
                        [ D.map Found (D.field "matches" (D.list D.string))
                        , D.map Failed (D.field "error" D.string)
                        ]
                    )
                    raw
                    |> Result.withDefault invalid

        Err _ ->
            invalid


invalid : Outcome
invalid =
    Failed "Invalid search response."


lines : Outcome -> List String
lines outcome =
    case outcome of
        Running ->
            [ "Searching..." ]

        Failed error ->
            [ error ]

        Found paths ->
            let
                count : Int
                count =
                    List.length paths

                suffix : String
                suffix =
                    if count == 1 then
                        " match."

                    else if count > 4 then
                        " matches (first 4 shown)"

                    else
                        " matches."
            in
            List.take 4 paths ++ [ String.fromInt count ++ suffix ]
