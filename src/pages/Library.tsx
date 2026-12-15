import { useEffect, useMemo, useState } from "react";
import { rankItem } from "@tanstack/match-sorter-utils";
import { useParams, useSearchParams } from "react-router-dom";
import { ClipLoader } from "react-spinners";
import "../App.css";
import DebouncedInput from "../components/DebouncedInput";
import { MyLink } from "../components/Link";
import { MyTable } from "../components/Table";
import { useFetchAlbums } from "../hooks/useFetchAlbums";
import { compare } from "../utils";

function artistCredit(artists: Artist[]) {
  return artists
    .map((artist) =>
      artist.join ? `${artist.name} ${artist.join}` : artist.name,
    )
    .join(" ");
}

function releaseMatches(release: Release, query: string) {
  if (!query) return true;
  const info = release.basic_information;
  const fields = [
    info.title,
    info.artists.map((artist) => artist.name).join(" "),
    info.year ? String(info.year) : "",
    info.genres.join(" "),
    info.labels.map((label) => label.name).join(" "),
    info.styles.join(" "),
  ];
  return fields.some((field) => rankItem(field, query).passed);
}

function Library() {
  const { userName } = useParams();
  const { albums, isLoading, error } = useFetchAlbums(userName);
  const [searchParams, setSearchParams] = useSearchParams();
  const [nowPlaying, setNowPlaying] = useState<Release | null>(null);
  const filter = searchParams.get("query") ?? "";

  const artists = useMemo(() => {
    const names = (albums ?? [])
      .map((album) => album.basic_information.artists[0]?.name)
      .filter((name): name is string => Boolean(name));
    return [...new Set(names)].sort(compare);
  }, [albums]);

  const visible = useMemo(
    () => (albums ?? []).filter((album) => releaseMatches(album, filter)),
    [albums, filter],
  );

  const playing = visible.some(
    (album) => album.instance_id === nowPlaying?.instance_id,
  )
    ? nowPlaying
    : null;

  useEffect(() => {
    if (!playing) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setNowPlaying(null);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [playing]);

  function setFilter(value: string) {
    if (value === filter) return;
    const params = new URLSearchParams();
    if (value) params.set("query", value);
    setSearchParams(params);
  }

  function putARecordOn() {
    const shelf = visible;
    const choices =
      nowPlaying && shelf.length > 1
        ? shelf.filter((album) => album.instance_id !== nowPlaying.instance_id)
        : shelf;
    if (choices.length === 0) return;
    setNowPlaying(choices[Math.floor(Math.random() * choices.length)]);
  }

  if (error) {
    return (
      <div className="font-mono text-center text-xl mt-20">
        <p>{error.message}</p>
        <div className="flex justify-center mt-10">
          <MyLink to="/" text="back" />
        </div>
      </div>
    );
  }

  if (isLoading || !albums) {
    return (
      <div className="flex justify-center content-center items-center min-h-screen">
        <ClipLoader size={40} />
      </div>
    );
  }

  return (
    <div className="flex h-[100svh] flex-col overflow-hidden">
      <h1 className="mt-4 shrink-0 text-center font-mono text-2xl md:mt-10">
        Disco <span className="text-sm text-gray-500">({albums.length})</span>
      </h1>

      <div className="mx-auto mt-4 grid w-full max-w-xl shrink-0 grid-cols-2 gap-3 px-4 md:mt-6">
        <select
          className="w-full border border-block bg-white p-4 font-mono text-lg shadow"
          onChange={(event) => {
            setFilter(
              event.target.value === "select an option"
                ? ""
                : event.target.value,
            );
          }}
          value={artists.includes(filter) ? filter : "select an option"}
        >
          <option value="select an option">All</option>
          {artists.map((artist) => (
            <option key={artist}>{artist}</option>
          ))}
        </select>

        <DebouncedInput
          value={filter}
          onChange={(value) => setFilter(String(value))}
          className="w-full border border-block bg-white p-4 font-mono text-lg shadow"
          placeholder="Search all..."
        />

        <button
          type="button"
          className="w-full rounded border border-transparent bg-green-200 p-4 font-mono text-lg hover:bg-green-300 disabled:opacity-50"
          onClick={putARecordOn}
          disabled={visible.length === 0}
        >
          put a record on
        </button>

        <MyLink
          to="/"
          text="logout"
          className="w-full rounded border border-transparent bg-green-200 p-4 text-center font-mono text-lg hover:bg-green-300"
        />
      </div>

      {playing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setNowPlaying(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="now-playing-title"
            className="w-full max-w-md bg-white p-6 font-mono text-center shadow-lg"
            onClick={(event) => event.stopPropagation()}
          >
            <p id="now-playing-title" className="text-xl">
              now playing: {playing.basic_information.title}
            </p>
            <img
              src={playing.basic_information.cover_image}
              alt=""
              className="mx-auto mt-6 h-56 w-56 object-cover shadow"
            />
            <p className="mt-4">
              {artistCredit(playing.basic_information.artists)}
            </p>
            {playing.basic_information.year > 0 && (
              <p className="text-gray-500">{playing.basic_information.year}</p>
            )}
            <div className="mt-6 flex justify-center gap-3">
              <button
                type="button"
                className="rounded bg-green-200 p-5 font-mono text-xl hover:bg-green-300 disabled:opacity-50"
                onClick={putARecordOn}
                disabled={visible.length < 2}
              >
                spin again
              </button>
              <button
                type="button"
                className="rounded bg-green-200 p-5 font-mono text-xl hover:bg-green-300"
                onClick={() => setNowPlaying(null)}
              >
                close
              </button>
            </div>
          </div>
        </div>
      )}

      <MyTable key="albums" items={visible} />
    </div>
  );
}

export default Library;
