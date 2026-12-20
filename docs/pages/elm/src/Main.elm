port module Main exposing (Flags, Model, Msg, Preset, main)

import Browser
import Html exposing (Html, aside, button, code, div, i, input, label, li, node, p, pre, small, span, strong, text, ul)
import Html.Attributes exposing (attribute, autocomplete, class, classList, for, hidden, id, maxlength, spellcheck, tabindex, title, type_, value)
import Html.Events exposing (onClick, onInput, onSubmit)
import Json.Decode as D
import Search exposing (Outcome(..))
import Set


port search : { id : Int, query : String } -> Cmd msg


port response : (D.Value -> msg) -> Sub msg


port copy : { id : Int, command : String } -> Cmd msg


port copied : ({ id : Int, ok : Bool } -> msg) -> Sub msg


type alias Preset =
    { query : String, label : String }


type alias Flags =
    { files : List String, presets : List Preset, initial : String, example : String, available : Bool }


type alias Model =
    { flags : Flags
    , draft : String
    , submitted : String
    , request : Int
    , outcome : Outcome
    , status : String
    }


type Msg
    = Edit String
    | Submit String
    | Answer D.Value
    | Copy
    | Copied { id : Int, ok : Bool }


main : Program Flags Model Msg
main =
    Browser.element
        { init = init
        , update = update
        , subscriptions = \_ -> Sub.batch [ response Answer, copied Copied ]
        , view = view
        }


init : Flags -> ( Model, Cmd Msg )
init flags =
    let
        model : Model
        model =
            Model flags flags.initial flags.initial 0 Running "Static example"
    in
    if flags.available then
        update (Submit flags.initial) model

    else
        ( model, Cmd.none )


update : Msg -> Model -> ( Model, Cmd Msg )
update msg model =
    case msg of
        Edit draft ->
            ( { model | draft = draft }, Cmd.none )

        Submit raw ->
            let
                request : Int
                request =
                    model.request + 1

                query : String
                query =
                    String.trim raw

                next : Model
                next =
                    { model | request = request, draft = query, submitted = query, status = "Local WASM" }
            in
            if String.isEmpty query || String.length query > 96 then
                ( { next | outcome = Failed "Enter one term, up to 96 characters." }, Cmd.none )

            else
                ( { next | outcome = Running }, search { id = request, query = query } )

        Answer raw ->
            ( { model | outcome = Search.receive model.request model.outcome raw }, Cmd.none )

        Copy ->
            ( model, copy { id = model.request, command = command model } )

        Copied result ->
            if result.id /= model.request then
                ( model, Cmd.none )

            else if result.ok then
                ( { model | status = "Copied" }, Cmd.none )

            else
                ( { model | status = "Selected" }, Cmd.none )


command : Model -> String
command model =
    "fsearch --cli --search '" ++ model.submitted ++ "'"


icon : String -> Html msg
icon name =
    i [ class ("icon " ++ name), attribute "aria-hidden" "true" ] []


action : String -> String -> String -> Msg -> Html Msg
action key name symbol message =
    button [ id key, type_ "button", title name, attribute "aria-label" name, onClick message ] [ icon symbol ]


view : Model -> Html Msg
view model =
    let
        flags : Flags
        flags =
            model.flags

        matches : List String
        matches =
            case model.outcome of
                Found paths ->
                    paths

                Running ->
                    []

                Failed _ ->
                    []

        preset : Preset -> Html Msg
        preset item =
            button
                [ type_ "button"
                , attribute "data-query" item.query
                , attribute "aria-pressed"
                    (if item.query == model.submitted then
                        "true"

                     else
                        "false"
                    )
                , onClick (Submit item.query)
                ]
                [ text item.label ]
    in
    div [ class "workspace" ]
        [ div [ class "shell" ]
            [ div [ class "bar" ]
                [ icon "terminal"
                , strong [] [ text "/demo" ]
                , span [ id "status" ] [ text model.status ]
                , if flags.available then
                    action "reset" "Reset search" "rotate-ccw" (Submit flags.initial)

                  else
                    text ""
                ]
            , if flags.available then
                live model matches

              else
                pre [ id "example" ] [ text flags.example ]
            , div [ class "shortcuts", hidden (not flags.available) ] (List.map preset flags.presets)
            ]
        , fileList flags.files matches
        ]


live : Model -> List String -> Html Msg
live model matches =
    let
        lines : List String
        lines =
            Search.lines model.outcome

        ( valid, status ) =
            case model.outcome of
                Failed _ ->
                    ( False, "Error" )

                Running ->
                    ( False, "Running" )

                Found _ ->
                    ( True, "Exit 0" )
    in
    div [ id "live" ]
        [ div [ class "prompt" ]
            [ span [] [ text "$" ]
            , code [ id "command" ] [ text (command model) ]
            , if valid then
                action "copy" "Copy command" "copy" Copy

              else
                text ""
            ]
        , node "search-output"
            [ id "tty"
            , attribute "aria-hidden" "true"
            , attribute "data-status" status
            , attribute "data-frame" (String.join "\n" lines)
            ]
            []
        , Html.form [ class "input", onSubmit (Submit model.draft) ]
            [ label [ for "query" ] [ text "query >" ]
            , input
                [ id "query"
                , type_ "text"
                , maxlength 96
                , autocomplete False
                , spellcheck False
                , attribute "autocapitalize" "off"
                , attribute "aria-describedby" "hint"
                , value model.draft
                , onInput Edit
                ]
                []
            , button [ id "go", type_ "submit", title "Run search", attribute "aria-label" "Run search" ] [ icon "corner-down-left" ]
            ]
        , div [ class "sr", attribute "role" "status", id "results" ]
            [ text
                (String.join "\n"
                    (if List.length matches > 4 then
                        matches ++ List.drop 4 lines

                     else
                        lines
                    )
                )
            ]
        , p [ id "hint" ] [ text "One term, sample files only.", span [] [ text status ] ]
        ]



-- @big_o {"function":"pages::fileList","id":"fixture","n":"files","work":"set operations","model":"O(n log n)"}


fileList : List String -> List String -> Html Msg
fileList files matches =
    let
        hits : Set.Set String
        hits =
            Set.fromList matches

        entry : Bool -> String -> Html Msg
        entry hit path =
            let
                name : String
                name =
                    String.split "/" path |> List.reverse |> List.head |> Maybe.withDefault path

                symbol : String
                symbol =
                    if String.endsWith ".png" path || String.endsWith ".jxl" path then
                        "file-image"

                    else
                        "file-text"
            in
            li [ attribute "data-path" path, classList [ ( "hit", hit ) ] ]
                [ icon symbol, span [] [ text name, small [] [ text (String.dropRight (String.length name) path) ] ], icon "check" ]
    in
    aside []
        [ div [ class "bar" ]
            [ icon "folder-open"
            , strong [] [ text "Sample files" ]
            , span [ id "count" ] [ text (String.fromInt (List.length matches) ++ " / " ++ String.fromInt (List.length files) ++ " files") ]
            ]
        , ul [ id "files", tabindex 0, attribute "aria-label" "Synthetic file index" ]
            (List.map (entry True) matches ++ List.map (entry False) (List.filter (\path -> not (Set.member path hits)) files))
        ]
